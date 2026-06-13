import { Router, type IRouter } from "express";
import { eq, and, asc } from "drizzle-orm";
import { db, carouselImagesTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";

const router: IRouter = Router();

function formatCarousel(c: typeof carouselImagesTable.$inferSelect) {
  return {
    id: c.id,
    panel: c.panel,
    title: c.title ?? null,
    subtitle: c.subtitle ?? null,
    imageUrl: c.imageUrl,
    redirectLink: c.redirectLink ?? null,
    sortOrder: c.sortOrder,
    isActive: c.isActive,
    createdAt: c.createdAt.toISOString(),
  };
}

// Public — returns active carousel images for a given panel
router.get("/carousels", async (req, res): Promise<void> => {
  const panel = typeof req.query.panel === "string" ? req.query.panel : null;
  const conditions = [eq(carouselImagesTable.isActive, true)];
  if (panel) conditions.push(eq(carouselImagesTable.panel, panel));
  const images = await db.select().from(carouselImagesTable)
    .where(and(...conditions))
    .orderBy(asc(carouselImagesTable.sortOrder));
  res.json(images.map(formatCarousel));
});

// Admin list — both /carousels/admin and /admin/carousels
async function adminListHandler(req: any, res: any): Promise<void> {
  const panel = typeof req.query.panel === "string" ? req.query.panel : null;
  const where = panel ? eq(carouselImagesTable.panel, panel) : undefined;
  const images = await db.select().from(carouselImagesTable)
    .where(where)
    .orderBy(asc(carouselImagesTable.sortOrder));
  res.json(images.map(formatCarousel));
}

router.get("/carousels/admin", authenticate, requireRole("admin"), adminListHandler);
router.get("/admin/carousels", authenticate, requireRole("admin"), adminListHandler);

// Admin create — both /carousels and /admin/carousels
async function adminCreateHandler(req: any, res: any): Promise<void> {
  const { panel, title, subtitle, imageUrl, redirectLink, sortOrder, isActive } = req.body;
  if (!panel || !imageUrl) {
    res.status(400).json({ error: "panel and imageUrl are required" }); return;
  }
  const [image] = await db.insert(carouselImagesTable).values({
    panel,
    title: title ?? null,
    subtitle: subtitle ?? null,
    imageUrl,
    redirectLink: redirectLink ?? null,
    sortOrder: sortOrder ?? 0,
    isActive: isActive ?? true,
  }).returning();
  res.status(201).json(formatCarousel(image));
}

router.post("/carousels", authenticate, requireRole("admin"), adminCreateHandler);
router.post("/admin/carousels", authenticate, requireRole("admin"), adminCreateHandler);

// Admin update — both /carousels/:id and /admin/carousels/:id
async function adminUpdateHandler(req: any, res: any): Promise<void> {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { panel, title, subtitle, imageUrl, redirectLink, sortOrder, isActive } = req.body;
  const update: Partial<typeof carouselImagesTable.$inferInsert> = {};
  if (panel != null) update.panel = panel;
  if (title !== undefined) update.title = title;
  if (subtitle !== undefined) update.subtitle = subtitle;
  if (imageUrl != null) update.imageUrl = imageUrl;
  if (redirectLink !== undefined) update.redirectLink = redirectLink;
  if (sortOrder != null) update.sortOrder = sortOrder;
  if (isActive != null) update.isActive = isActive;
  const [image] = await db.update(carouselImagesTable).set(update).where(eq(carouselImagesTable.id, id)).returning();
  if (!image) { res.status(404).json({ error: "Carousel image not found" }); return; }
  res.json(formatCarousel(image));
}

router.patch("/carousels/:id", authenticate, requireRole("admin"), adminUpdateHandler);
router.patch("/admin/carousels/:id", authenticate, requireRole("admin"), adminUpdateHandler);

// Admin delete — both /carousels/:id and /admin/carousels/:id
async function adminDeleteHandler(req: any, res: any): Promise<void> {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(carouselImagesTable).where(eq(carouselImagesTable.id, id));
  res.sendStatus(204);
}

router.delete("/carousels/:id", authenticate, requireRole("admin"), adminDeleteHandler);
router.delete("/admin/carousels/:id", authenticate, requireRole("admin"), adminDeleteHandler);

export default router;
