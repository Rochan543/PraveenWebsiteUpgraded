import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, trackingUpdatesTable, usersTable, ordersTable } from "@workspace/db";
import { authenticate } from "../middlewares/authenticate";
import { GetOrderTrackingParams, AddTrackingUpdateParams, AddTrackingUpdateBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/tracking/:orderId", authenticate, async (req, res): Promise<void> => {
  const params = GetOrderTrackingParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid orderId" }); return; }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.orderId));
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }

  // Only the order owner, admin, or the assigned delivery partner may view tracking
  const role = req.user!.role;
  // Delivery partner may only track orders assigned to them
  if (role === "delivery_partner" && order.deliveryPartnerId !== req.user!.id) {
    res.status(403).json({ error: "You are not assigned to this order" }); return;
  }
  // Regular users may only track their own orders
  if (role !== "admin" && role !== "delivery_partner" && order.userId !== req.user!.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const updates = await db.select().from(trackingUpdatesTable)
    .where(eq(trackingUpdatesTable.orderId, params.data.orderId))
    .orderBy(trackingUpdatesTable.updatedAt);

  let deliveryPartnerName: string | null = null;
  let deliveryPartnerPhone: string | null = null;
  if (order.deliveryPartnerId) {
    const [dp] = await db.select({ name: usersTable.name, phone: usersTable.phone })
      .from(usersTable).where(eq(usersTable.id, order.deliveryPartnerId));
    deliveryPartnerName = dp?.name ?? null;
    deliveryPartnerPhone = dp?.phone ?? null;
  }

  res.json({
    orderId: params.data.orderId,
    deliveryPartnerName,
    deliveryPartnerPhone,
    updates: updates.map((u) => ({
      id: u.id,
      orderId: u.orderId,
      status: u.status,
      note: u.note ?? null,
      updatedBy: u.updatedBy ?? null,
      updatedAt: u.updatedAt.toISOString(),
    })),
  });
});

router.post("/tracking/:orderId", authenticate, async (req, res): Promise<void> => {
  const params = AddTrackingUpdateParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid orderId" }); return; }
  const parsed = AddTrackingUpdateBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [update] = await db.insert(trackingUpdatesTable).values({
    orderId: params.data.orderId,
    status: parsed.data.status,
    note: parsed.data.note ?? null,
    updatedBy: req.user!.name,
  }).returning();
  res.status(201).json({
    id: update.id,
    orderId: update.orderId,
    status: update.status,
    note: update.note ?? null,
    updatedBy: update.updatedBy ?? null,
    updatedAt: update.updatedAt.toISOString(),
  });
});

export default router;
