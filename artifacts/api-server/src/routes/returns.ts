import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, returnsTable, ordersTable, usersTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import { UpdateReturnStatusParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function formatReturn(r: typeof returnsTable.$inferSelect) {
  const [order] = await db.select({ orderNumber: ordersTable.orderNumber }).from(ordersTable).where(eq(ordersTable.id, r.orderId));
  let deliveryPartnerName: string | null = null;
  if (r.deliveryPartnerId) {
    const [dp] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, r.deliveryPartnerId));
    deliveryPartnerName = dp?.name ?? null;
  }
  return {
    id: r.id,
    orderId: r.orderId,
    orderNumber: order?.orderNumber ?? null,
    userId: r.userId,
    productId: r.productId ?? null,
    reason: r.reason,
    description: r.description ?? null,
    issueType: r.issueType ?? null,
    imageProof: r.imageProof ?? [],
    preferredResolution: r.preferredResolution ?? null,
    deliveryPartnerId: r.deliveryPartnerId ?? null,
    deliveryPartnerName,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
  };
}

router.get("/returns", authenticate, async (req, res): Promise<void> => {
  let returns;
  if (req.user!.role === "admin") {
    returns = await db.select().from(returnsTable).orderBy(desc(returnsTable.createdAt));
  } else if (req.user!.role === "delivery_partner") {
    returns = await db.select().from(returnsTable)
      .where(eq(returnsTable.deliveryPartnerId, req.user!.id))
      .orderBy(desc(returnsTable.createdAt));
  } else {
    returns = await db.select().from(returnsTable)
      .where(eq(returnsTable.userId, req.user!.id))
      .orderBy(desc(returnsTable.createdAt));
  }
  const result = await Promise.all(returns.map(formatReturn));
  res.json(result);
});

const VALID_ISSUE_TYPES = ["damaged", "wrong_item", "quality", "not_as_described", "other"];
const VALID_RESOLUTIONS = ["refund", "replacement", "store_credit"];

router.post("/returns", authenticate, async (req, res): Promise<void> => {
  const { orderId, productId, reason, description, issueType, imageProof, preferredResolution } = req.body;
  if (!orderId || typeof orderId !== "number") { res.status(400).json({ error: "orderId is required" }); return; }
  if (!reason || typeof reason !== "string") { res.status(400).json({ error: "reason is required" }); return; }
  if (issueType && !VALID_ISSUE_TYPES.includes(issueType)) { res.status(400).json({ error: "Invalid issueType" }); return; }
  if (preferredResolution && !VALID_RESOLUTIONS.includes(preferredResolution)) { res.status(400).json({ error: "Invalid preferredResolution" }); return; }

  const [ret] = await db.insert(returnsTable).values({
    orderId,
    userId: req.user!.id,
    productId: typeof productId === "number" ? productId : null,
    reason,
    description: description ?? null,
    issueType: issueType ?? null,
    imageProof: Array.isArray(imageProof) ? imageProof : [],
    preferredResolution: preferredResolution ?? null,
  }).returning();
  const result = await formatReturn(ret);
  res.status(201).json(result);
});

router.patch("/returns/:id/status", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = UpdateReturnStatusParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const { status, deliveryPartnerId } = req.body;

  const updateData: Partial<typeof returnsTable.$inferInsert> = {};
  if (status && typeof status === "string") updateData.status = status;
  if (typeof deliveryPartnerId === "number") updateData.deliveryPartnerId = deliveryPartnerId;

  const [ret] = await db.update(returnsTable).set(updateData).where(eq(returnsTable.id, params.data.id)).returning();
  if (!ret) { res.status(404).json({ error: "Return request not found" }); return; }
  const result = await formatReturn(ret);
  res.json(result);
});

export default router;
