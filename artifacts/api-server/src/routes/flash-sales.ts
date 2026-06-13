import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, flashSalesTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import { CreateFlashSaleBody, UpdateFlashSaleBody, UpdateFlashSaleParams, DeleteFlashSaleParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatSale(s: typeof flashSalesTable.$inferSelect) {
  return {
    id: s.id,
    title: s.title,
    description: s.description ?? null,
    bannerImage: s.bannerImage ?? null,
    discountPercent: Number(s.discountPercent),
    startTime: s.startTime.toISOString(),
    endTime: s.endTime.toISOString(),
    isActive: s.isActive,
    productIds: s.productIds,
  };
}

router.get("/flash-sales", async (_req, res): Promise<void> => {
  const sales = await db.select().from(flashSalesTable).where(eq(flashSalesTable.isActive, true));
  res.json(sales.map(formatSale));
});

router.post("/flash-sales", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const parsed = CreateFlashSaleBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [sale] = await db.insert(flashSalesTable).values({
    title: parsed.data.title,
    description: parsed.data.description ?? null,
    bannerImage: parsed.data.bannerImage ?? null,
    discountPercent: String(parsed.data.discountPercent),
    startTime: new Date(parsed.data.startTime),
    endTime: new Date(parsed.data.endTime),
    isActive: parsed.data.isActive ?? true,
    productIds: parsed.data.productIds ?? [],
  }).returning();
  res.status(201).json(formatSale(sale));
});

router.put("/flash-sales/:id", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = UpdateFlashSaleParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateFlashSaleBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const update: Partial<typeof flashSalesTable.$inferInsert> = {};
  if (parsed.data.title != null) update.title = parsed.data.title;
  if (parsed.data.description != null) update.description = parsed.data.description;
  if (parsed.data.bannerImage != null) update.bannerImage = parsed.data.bannerImage;
  if (parsed.data.discountPercent != null) update.discountPercent = String(parsed.data.discountPercent);
  if (parsed.data.startTime != null) update.startTime = new Date(parsed.data.startTime);
  if (parsed.data.endTime != null) update.endTime = new Date(parsed.data.endTime);
  if (parsed.data.isActive != null) update.isActive = parsed.data.isActive;
  if (parsed.data.productIds != null) update.productIds = parsed.data.productIds;
  const [sale] = await db.update(flashSalesTable).set(update).where(eq(flashSalesTable.id, params.data.id)).returning();
  if (!sale) { res.status(404).json({ error: "Flash sale not found" }); return; }
  res.json(formatSale(sale));
});

router.delete("/flash-sales/:id", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = DeleteFlashSaleParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(flashSalesTable).where(eq(flashSalesTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
