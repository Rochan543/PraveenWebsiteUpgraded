import { Router, type IRouter } from "express";
import { eq, and, desc, sql } from "drizzle-orm";
import { db, productReviewsTable, usersTable, ordersTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";

const router: IRouter = Router();

function formatReview(r: typeof productReviewsTable.$inferSelect, userName?: string) {
  return {
    id: r.id,
    productId: r.productId,
    userId: r.userId,
    orderId: r.orderId ?? null,
    userName: userName ?? null,
    rating: Number(r.rating),
    title: r.title ?? null,
    body: r.body ?? null,
    images: r.images,
    videos: r.videos,
    isApproved: r.isApproved,
    isVisible: r.isVisible,
    isTestimonial: r.isTestimonial,
    isVerifiedPurchase: r.isVerifiedPurchase,
    createdAt: r.createdAt.toISOString(),
  };
}

// Public: get testimonials for homepage
router.get("/testimonials", async (_req, res): Promise<void> => {
  const testimonials = await db.select().from(productReviewsTable)
    .where(and(
      eq(productReviewsTable.isApproved, true),
      eq(productReviewsTable.isVisible, true),
      eq(productReviewsTable.isTestimonial, true),
    ))
    .orderBy(desc(productReviewsTable.createdAt))
    .limit(6);

  const userIds = [...new Set(testimonials.map((r) => r.userId))];
  const users = userIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(sql`${usersTable.id} = ANY(${userIds})`)
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));
  res.json(testimonials.map((r) => formatReview(r, userMap.get(r.userId))));
});

// Public: get approved reviews for a product
router.get("/products/:id/reviews", async (req, res): Promise<void> => {
  const productId = parseInt(req.params.id, 10);
  if (isNaN(productId)) { res.status(400).json({ error: "Invalid product id" }); return; }

  const reviews = await db.select().from(productReviewsTable)
    .where(and(eq(productReviewsTable.productId, productId), eq(productReviewsTable.isApproved, true), eq(productReviewsTable.isVisible, true)))
    .orderBy(desc(productReviewsTable.createdAt));

  const userIds = [...new Set(reviews.map((r) => r.userId))];
  const users = userIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(sql`${usersTable.id} = ANY(${userIds})`)
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const [avgResult] = await db.select({ avg: sql<number>`avg(${productReviewsTable.rating})`, count: sql<number>`count(*)` })
    .from(productReviewsTable)
    .where(and(eq(productReviewsTable.productId, productId), eq(productReviewsTable.isApproved, true)));

  res.json({
    reviews: reviews.map((r) => formatReview(r, userMap.get(r.userId))),
    averageRating: avgResult?.avg ? Number(Number(avgResult.avg).toFixed(1)) : null,
    reviewCount: Number(avgResult?.count ?? 0),
  });
});

// User: submit a review
router.post("/products/:id/reviews", authenticate, async (req, res): Promise<void> => {
  const productId = parseInt(req.params.id, 10);
  if (isNaN(productId)) { res.status(400).json({ error: "Invalid product id" }); return; }

  const { rating, title, body, images, videos, orderId } = req.body;
  if (!rating || rating < 1 || rating > 5) {
    res.status(400).json({ error: "Rating must be between 1 and 5" }); return;
  }

  // Check if already reviewed
  const existing = await db.select().from(productReviewsTable)
    .where(and(eq(productReviewsTable.productId, productId), eq(productReviewsTable.userId, req.user!.id)));
  if (existing.length > 0) {
    res.status(409).json({ error: "You have already reviewed this product" }); return;
  }

  let isVerifiedPurchase = false;
  if (orderId) {
    const [order] = await db.select().from(ordersTable)
      .where(and(eq(ordersTable.id, orderId), eq(ordersTable.userId, req.user!.id)));
    if (!order) { res.status(403).json({ error: "Order not found" }); return; }
    if (order.status !== "delivered") { res.status(400).json({ error: "Can only review after delivery" }); return; }
    isVerifiedPurchase = true;
  } else {
    // Check if user has any delivered order containing this product
    const deliveredOrders = await db.select({ id: ordersTable.id }).from(ordersTable)
      .where(and(eq(ordersTable.userId, req.user!.id), eq(ordersTable.status, "delivered")));
    isVerifiedPurchase = deliveredOrders.length > 0;
  }

  const [review] = await db.insert(productReviewsTable).values({
    productId,
    userId: req.user!.id,
    orderId: orderId ?? null,
    rating: String(rating),
    title: title ?? null,
    body: body ?? null,
    images: Array.isArray(images) ? images : [],
    videos: Array.isArray(videos) ? videos : [],
    isApproved: false,
    isVerifiedPurchase,
  }).returning();

  const [user] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user!.id));
  res.status(201).json(formatReview(review, user?.name));
});

// Admin: list all reviews (with moderation)
router.get("/admin/reviews", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const productId = req.query.productId ? parseInt(String(req.query.productId), 10) : null;
  const where = productId ? eq(productReviewsTable.productId, productId) : undefined;
  const reviews = await db.select().from(productReviewsTable).where(where).orderBy(desc(productReviewsTable.createdAt));
  const userIds = [...new Set(reviews.map((r) => r.userId))];
  const users = userIds.length > 0
    ? await db.select({ id: usersTable.id, name: usersTable.name }).from(usersTable).where(sql`${usersTable.id} = ANY(${userIds})`)
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));
  res.json(reviews.map((r) => formatReview(r, userMap.get(r.userId))));
});

// Admin: update review (approve/reject/toggle visibility/toggle testimonial)
router.patch("/admin/reviews/:id", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { isApproved, isVisible, isTestimonial } = req.body;
  const update: Partial<typeof productReviewsTable.$inferInsert> = {};
  if (isApproved != null) update.isApproved = isApproved;
  if (isVisible != null) update.isVisible = isVisible;
  if (isTestimonial != null) update.isTestimonial = isTestimonial;
  const [review] = await db.update(productReviewsTable).set(update).where(eq(productReviewsTable.id, id)).returning();
  if (!review) { res.status(404).json({ error: "Review not found" }); return; }
  res.json(formatReview(review));
});

// Admin: delete review
router.delete("/admin/reviews/:id", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(productReviewsTable).where(eq(productReviewsTable.id, id));
  res.sendStatus(204);
});

export default router;
