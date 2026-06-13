import { Router, type IRouter } from "express";
import { eq, sql, and, desc } from "drizzle-orm";
import { db, ordersTable, usersTable, productsTable, orderItemsTable, addressesTable } from "@workspace/db";
import { authenticate } from "../middlewares/authenticate";

const router: IRouter = Router();

async function buildOrderSummary(order: typeof ordersTable.$inferSelect) {
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
  const [address] = await db.select().from(addressesTable).where(eq(addressesTable.id, order.addressId));
  const [user] = await db.select({ name: usersTable.name, email: usersTable.email, phone: usersTable.phone }).from(usersTable).where(eq(usersTable.id, order.userId));
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    userName: user?.name ?? null,
    userEmail: user?.email ?? null,
    userPhone: user?.phone ?? null,
    status: order.status,
    paymentMethod: order.paymentMethod,
    total: Number(order.total),
    discount: Number(order.discount),
    panel: order.panel,
    deliveryPartnerId: order.deliveryPartnerId ?? null,
    deliveryPartnerName: null,
    shippingAddress: address
      ? { id: address.id, fullName: address.fullName, phone: address.phone, addressLine1: address.addressLine1, addressLine2: address.addressLine2 ?? null, city: address.city, state: address.state, pincode: address.pincode, isDefault: address.isDefault }
      : null,
    items: items.map((i) => ({
      id: i.id,
      productId: i.productId,
      productName: i.productName,
      productImage: i.productImage ?? null,
      variantId: i.variantId ?? null,
      variantColor: i.variantColor ?? null,
      quantity: i.quantity,
      price: Number(i.price),
      discountPrice: i.discountPrice != null ? Number(i.discountPrice) : null,
    })),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

router.get("/dashboard/admin-summary", authenticate, async (req, res): Promise<void> => {
  if (req.user!.role !== "admin") { res.status(403).json({ error: "Admin only" }); return; }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [totalRev] = await db.select({ sum: sql<string>`COALESCE(SUM(total), 0)` }).from(ordersTable);
  const [todayRev] = await db.select({ sum: sql<string>`COALESCE(SUM(total), 0)` }).from(ordersTable).where(sql`created_at >= ${today}`);
  const [monthRev] = await db.select({ sum: sql<string>`COALESCE(SUM(total), 0)` }).from(ordersTable).where(sql`created_at >= ${monthStart}`);
  const [totalOrders] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable);
  const [pendingOrders] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(eq(ordersTable.status, "pending"));
  const [deliveredOrders] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(eq(ordersTable.status, "delivered"));
  const [totalUsers] = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.role, "user"));
  const [wholesaleUsers] = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.role, "wholesale"));
  const [totalProducts] = await db.select({ count: sql<number>`count(*)` }).from(productsTable);

  const recentOrders = await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt)).limit(5);
  const recentOrdersFormatted = await Promise.all(recentOrders.map(buildOrderSummary));

  res.json({
    totalRevenue: Number(totalRev?.sum ?? 0),
    todayRevenue: Number(todayRev?.sum ?? 0),
    monthlyRevenue: Number(monthRev?.sum ?? 0),
    totalOrders: Number(totalOrders?.count ?? 0),
    pendingOrders: Number(pendingOrders?.count ?? 0),
    deliveredOrders: Number(deliveredOrders?.count ?? 0),
    totalUsers: Number(totalUsers?.count ?? 0),
    wholesaleUsers: Number(wholesaleUsers?.count ?? 0),
    totalProducts: Number(totalProducts?.count ?? 0),
    recentOrders: recentOrdersFormatted,
    topProducts: [],
  });
});

router.get("/dashboard/user-summary", authenticate, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const [totalOrders] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(eq(ordersTable.userId, userId));
  const [pendingOrders] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(and(eq(ordersTable.userId, userId), eq(ordersTable.status, "pending")));
  const [deliveredOrders] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(and(eq(ordersTable.userId, userId), eq(ordersTable.status, "delivered")));
  const recentOrders = await db.select().from(ordersTable).where(eq(ordersTable.userId, userId)).orderBy(desc(ordersTable.createdAt)).limit(3);
  const recentFormatted = await Promise.all(recentOrders.map(buildOrderSummary));
  res.json({
    totalOrders: Number(totalOrders?.count ?? 0),
    pendingOrders: Number(pendingOrders?.count ?? 0),
    deliveredOrders: Number(deliveredOrders?.count ?? 0),
    recentOrders: recentFormatted,
  });
});

router.get("/dashboard/delivery-summary", authenticate, async (req, res): Promise<void> => {
  const partnerId = req.user!.id;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [assigned] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(eq(ordersTable.deliveryPartnerId, partnerId));
  const [deliveredToday] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(and(eq(ordersTable.deliveryPartnerId, partnerId), eq(ordersTable.status, "delivered"), sql`updated_at >= ${today}`));
  const [totalDelivered] = await db.select({ count: sql<number>`count(*)` }).from(ordersTable).where(and(eq(ordersTable.deliveryPartnerId, partnerId), eq(ordersTable.status, "delivered")));
  const pendingOrders = await db.select().from(ordersTable).where(eq(ordersTable.deliveryPartnerId, partnerId)).orderBy(desc(ordersTable.updatedAt)).limit(50);
  const pendingFormatted = await Promise.all(pendingOrders.map(buildOrderSummary));
  res.json({
    assignedOrders: Number(assigned?.count ?? 0),
    deliveredToday: Number(deliveredToday?.count ?? 0),
    totalDelivered: Number(totalDelivered?.count ?? 0),
    pendingOrders: pendingFormatted,
  });
});

export default router;
