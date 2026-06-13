import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, usersTable, ordersTable, orderItemsTable, addressesTable, trackingUpdatesTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import { CreateDeliveryPartnerBody } from "@workspace/api-zod";
import { hashPassword } from "../lib/auth";

const router: IRouter = Router();

async function buildDeliveryOrderResponse(order: typeof ordersTable.$inferSelect) {
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
  const [address] = await db.select().from(addressesTable).where(eq(addressesTable.id, order.addressId));
  const [user] = await db.select({ name: usersTable.name, email: usersTable.email, phone: usersTable.phone })
    .from(usersTable).where(eq(usersTable.id, order.userId));
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    userName: user?.name ?? null,
    userEmail: user?.email ?? null,
    userPhone: user?.phone ?? null,
    status: order.status,
    paymentMethod: order.paymentMethod,
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    promoDiscount: Number(order.promoDiscount ?? 0),
    total: Number(order.total),
    panel: order.panel,
    deliveryPartnerId: order.deliveryPartnerId ?? null,
    shippingAddress: address ? {
      id: address.id, fullName: address.fullName, phone: address.phone,
      addressLine1: address.addressLine1, addressLine2: address.addressLine2 ?? null,
      city: address.city, state: address.state, pincode: address.pincode, isDefault: address.isDefault,
    } : null,
    items: items.map((i) => ({
      id: i.id, productId: i.productId, productName: i.productName,
      productImage: i.productImage ?? null, variantId: i.variantId ?? null,
      variantColor: i.variantColor ?? null, quantity: i.quantity,
      price: Number(i.price), discountPrice: i.discountPrice != null ? Number(i.discountPrice) : null,
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

router.get("/delivery-partners", authenticate, requireRole("admin"), async (_req, res): Promise<void> => {
  const partners = await db.select().from(usersTable).where(eq(usersTable.role, "delivery_partner"));
  res.json(partners.map((p) => ({
    id: p.id, name: p.name, email: p.email, phone: p.phone ?? "",
    isActive: p.isActive, totalDeliveries: 0, createdAt: p.createdAt.toISOString(),
  })));
});

router.post("/delivery-partners", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const parsed = CreateDeliveryPartnerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
  if (existing) { res.status(409).json({ error: "Email already registered" }); return; }
  const passwordHash = await hashPassword(parsed.data.password);
  const [partner] = await db.insert(usersTable).values({
    name: parsed.data.name, email: parsed.data.email, phone: parsed.data.phone,
    passwordHash, role: "delivery_partner",
  }).returning();
  res.status(201).json({
    id: partner.id, name: partner.name, email: partner.email,
    phone: partner.phone ?? "", isActive: partner.isActive,
    totalDeliveries: 0, createdAt: partner.createdAt.toISOString(),
  });
});

router.get("/delivery/orders", authenticate, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  if (req.user!.role !== "delivery_partner" && req.user!.role !== "admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  const partnerId = req.user!.role === "admin" && req.query.partnerId
    ? parseInt(String(req.query.partnerId), 10)
    : userId;
  const orders = await db.select().from(ordersTable)
    .where(eq(ordersTable.deliveryPartnerId, partnerId))
    .orderBy(desc(ordersTable.updatedAt));
  const result = await Promise.all(orders.map(buildDeliveryOrderResponse));
  res.json(result);
});

router.get("/delivery/history", authenticate, async (req, res): Promise<void> => {
  if (req.user!.role !== "delivery_partner" && req.user!.role !== "admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  const delivered = await db.select().from(ordersTable)
    .where(eq(ordersTable.deliveryPartnerId, req.user!.id))
    .orderBy(desc(ordersTable.updatedAt))
    .limit(50);
  const result = await Promise.all(delivered.map(buildDeliveryOrderResponse));
  res.json(result.filter((o) => ["delivered", "return_picked", "cancelled"].includes(o.status)));
});

router.get("/delivery-partners/:id/orders", authenticate, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  if (req.user!.role !== "admin" && req.user!.id !== id) { res.status(403).json({ error: "Forbidden" }); return; }
  const orders = await db.select().from(ordersTable).where(eq(ordersTable.deliveryPartnerId, id));
  const result = await Promise.all(orders.map(buildDeliveryOrderResponse));
  res.json(result);
});

export default router;
