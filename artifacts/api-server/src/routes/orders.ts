import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import {
  db, ordersTable, orderItemsTable, cartItemsTable, addressesTable,
  usersTable, productsTable, productVariantsTable, promoCodesTable, trackingUpdatesTable,
} from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import {
  ListOrdersQueryParams, CreateOrderBody, GetOrderParams,
  UpdateOrderStatusBody, UpdateOrderStatusParams,
  AssignDeliveryPartnerBody, AssignDeliveryPartnerParams,
  ListAllOrdersQueryParams,
} from "@workspace/api-zod";
import crypto from "crypto";
import { calculateEta } from "../lib/eta";

const router: IRouter = Router();

function formatAddress(a: typeof addressesTable.$inferSelect) {
  return {
    id: a.id, fullName: a.fullName, phone: a.phone,
    addressLine1: a.addressLine1, addressLine2: a.addressLine2 ?? null,
    city: a.city, state: a.state, pincode: a.pincode, isDefault: a.isDefault,
  };
}

async function buildOrderResponse(order: typeof ordersTable.$inferSelect) {
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
  const [address] = await db.select().from(addressesTable).where(eq(addressesTable.id, order.addressId));
  const [user] = await db.select({ name: usersTable.name, email: usersTable.email, phone: usersTable.phone })
    .from(usersTable).where(eq(usersTable.id, order.userId));
  let deliveryPartnerName: string | null = null;
  let deliveryPartnerPhone: string | null = null;
  if (order.deliveryPartnerId) {
    const [dp] = await db.select({ name: usersTable.name, phone: usersTable.phone })
      .from(usersTable).where(eq(usersTable.id, order.deliveryPartnerId));
    deliveryPartnerName = dp?.name ?? null;
    deliveryPartnerPhone = dp?.phone ?? null;
  }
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
    promoCode: order.promoCode ?? null,
    promoCodeId: order.promoCodeId ?? null,
    promoDiscount: Number(order.promoDiscount ?? 0),
    total: Number(order.total),
    panel: order.panel,
    deliveryPartnerId: order.deliveryPartnerId ?? null,
    deliveryPartnerName,
    deliveryPartnerPhone,
    expectedDeliveryDate: order.expectedDeliveryDate ?? null,
    expectedDeliveryTimeSlot: order.expectedDeliveryTimeSlot ?? null,
    deliveryEtaSource: order.deliveryEtaSource ?? "auto",
    shippingAddress: address ? formatAddress(address) : null,
    items: items.map((i) => ({
      id: i.id, productId: i.productId, productName: i.productName,
      productImage: i.productImage ?? null, variantId: i.variantId ?? null,
      variantColor: i.variantColor ?? null, quantity: i.quantity,
      price: Number(i.price), discountPrice: i.discountPrice != null ? Number(i.discountPrice) : null,
    })),
    notes: order.notes ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };
}

router.get("/orders", authenticate, async (req, res): Promise<void> => {
  const params = ListOrdersQueryParams.safeParse(req.query);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const userId = req.user!.id;
  const orders = await db.select().from(ordersTable)
    .where(eq(ordersTable.userId, userId)).orderBy(desc(ordersTable.createdAt));
  const result = await Promise.all(orders.map(buildOrderResponse));
  res.json(result);
});

router.post("/orders", authenticate, async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const cartItems = await db.select().from(cartItemsTable).where(eq(cartItemsTable.userId, req.user!.id));
  if (cartItems.length === 0) { res.status(400).json({ error: "Cart is empty" }); return; }

  const [address] = await db.select().from(addressesTable)
    .where(and(eq(addressesTable.id, parsed.data.addressId), eq(addressesTable.userId, req.user!.id)));
  if (!address) { res.status(404).json({ error: "Address not found" }); return; }

  let subtotal = 0, productDiscount = 0;
  const itemData = [];
  for (const item of cartItems) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (!product) continue;
    let price = Number(product.price);
    let discountPrice: number | null = product.discountPrice != null ? Number(product.discountPrice) : null;
    let productImage = product.images[0] ?? null;
    let variantColor: string | null = null;
    if (item.variantId) {
      const [v] = await db.select().from(productVariantsTable).where(eq(productVariantsTable.id, item.variantId));
      if (v) {
        price = Number(v.price);
        discountPrice = v.discountPrice != null ? Number(v.discountPrice) : null;
        variantColor = v.color;
        if (v.images.length > 0) productImage = v.images[0];
      }
    }
    const effectivePrice = discountPrice ?? price;
    subtotal += price * item.quantity;
    productDiscount += (price - effectivePrice) * item.quantity;
    itemData.push({ productId: item.productId, variantId: item.variantId ?? null, productName: product.name, productImage, variantColor, quantity: item.quantity, price, discountPrice });
  }

  const promoCodeInput = (parsed.data as { promoCode?: string }).promoCode;

  // ── Promo > flash-sale > product discount priority ──────────────────────────
  // If a promo code is submitted it MUST be valid — reject the order otherwise.
  // A valid promo replaces the product discount entirely (no stacking).
  let appliedDiscount = productDiscount;
  let promoDiscount = 0;
  let promoCodeId: number | null = null;
  let promoCodeStr: string | null = null;

  if (promoCodeInput) {
    const [promo] = await db.select().from(promoCodesTable)
      .where(and(eq(promoCodesTable.code, promoCodeInput.toUpperCase()), eq(promoCodesTable.isActive, true)));

    if (!promo) {
      res.status(400).json({ error: "Invalid promo code" }); return;
    }
    if (promo.expiryDate && new Date(promo.expiryDate) < new Date()) {
      res.status(400).json({ error: "Promo code has expired" }); return;
    }
    if (promo.usageLimit != null && promo.usageCount >= promo.usageLimit) {
      res.status(400).json({ error: "Promo code usage limit reached" }); return;
    }
    if (subtotal < Number(promo.minOrderValue)) {
      res.status(400).json({ error: `Minimum order value ₹${promo.minOrderValue} required for this promo` }); return;
    }

    // Enforce applicableCategories / applicableProducts constraints (same as /validate)
    if (promo.applicableProducts.length > 0 || promo.applicableCategories.length > 0) {
      let applicable = false;
      for (const item of itemData) {
        if (promo.applicableProducts.includes(item.productId)) { applicable = true; break; }
        const [prod] = await db.select({ categoryId: productsTable.categoryId })
          .from(productsTable).where(eq(productsTable.id, item.productId));
        if (prod && promo.applicableCategories.includes(prod.categoryId)) { applicable = true; break; }
      }
      if (!applicable) {
        res.status(400).json({ error: "Promo code not applicable to items in cart" }); return;
      }
    }

    // Compute promo discount on full subtotal (before any product discounts)
    if (promo.discountType === "percentage") {
      promoDiscount = (subtotal * Number(promo.discountValue)) / 100;
    } else {
      promoDiscount = Math.min(Number(promo.discountValue), subtotal);
    }
    promoDiscount = Math.round(promoDiscount * 100) / 100;
    promoCodeId = promo.id;
    promoCodeStr = promo.code;

    // Promo replaces product discount (higher priority — no stacking)
    appliedDiscount = promoDiscount;

    await db.update(promoCodesTable).set({ usageCount: promo.usageCount + 1 }).where(eq(promoCodesTable.id, promo.id));
  }

  const finalTotal = Math.max(0, subtotal - appliedDiscount);

  // Calculate ETA based on delivery address state/pincode
  const [deliveryAddress] = await db.select().from(addressesTable).where(eq(addressesTable.id, parsed.data.addressId));
  const eta = calculateEta(
    deliveryAddress?.state ?? null,
    deliveryAddress?.pincode ?? null,
    parsed.data.panel ?? "user"
  );
  const { expectedDeliveryDate, expectedDeliveryTimeSlot } = eta;

  const orderNumber = `VRC${Date.now().toString().slice(-8)}${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
  const [order] = await db.insert(ordersTable).values({
    orderNumber,
    userId: req.user!.id,
    addressId: parsed.data.addressId,
    panel: parsed.data.panel,
    subtotal: String(subtotal),
    discount: String(appliedDiscount),
    promoCodeId,
    promoCode: promoCodeStr,
    promoDiscount: String(promoDiscount),
    total: String(finalTotal),
    expectedDeliveryDate,
    expectedDeliveryTimeSlot,
    deliveryEtaSource: eta.deliveryEtaSource,
    notes: parsed.data.notes ?? null,
  }).returning();

  await db.insert(orderItemsTable).values(itemData.map((i) => ({
    orderId: order.id,
    productId: i.productId,
    variantId: i.variantId,
    productName: i.productName,
    productImage: i.productImage,
    variantColor: i.variantColor,
    quantity: i.quantity,
    price: String(i.price),
    discountPrice: i.discountPrice != null ? String(i.discountPrice) : null,
  })));

  await db.insert(trackingUpdatesTable).values({
    orderId: order.id,
    status: "confirmed",
    note: "Order placed successfully (COD)",
    updatedBy: req.user!.name,
  });

  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.user!.id));
  const result = await buildOrderResponse(order);
  res.status(201).json(result);
});

router.get("/orders/admin", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = ListAllOrdersQueryParams.safeParse(req.query);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const conditions = [];
  if (params.data.status) conditions.push(eq(ordersTable.status, params.data.status));
  if (params.data.panel) conditions.push(eq(ordersTable.panel, params.data.panel));
  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const orders = await db.select().from(ordersTable).where(where).orderBy(desc(ordersTable.createdAt)).limit(100);
  const result = await Promise.all(orders.map(buildOrderResponse));
  res.json(result);
});

router.get("/orders/:id", authenticate, async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  if (req.user!.role !== "admin" && req.user!.role !== "delivery_partner" && order.userId !== req.user!.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  const result = await buildOrderResponse(order);
  res.json(result);
});

// PATCH /orders/:id/eta — admin can override expected delivery date/slot
router.patch("/orders/:id/eta", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { expectedDeliveryDate, expectedDeliveryTimeSlot } = req.body;
  if (!expectedDeliveryDate) { res.status(400).json({ error: "expectedDeliveryDate is required" }); return; }
  const [order] = await db.update(ordersTable)
    .set({ expectedDeliveryDate, expectedDeliveryTimeSlot: expectedDeliveryTimeSlot ?? "10:00 AM – 6:00 PM", deliveryEtaSource: "manual" })
    .where(eq(ordersTable.id, id))
    .returning();
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }
  const result = await buildOrderResponse(order);
  res.json(result);
});

// GET /orders/:id/tracking — returns tracking updates + delivery partner info
router.get("/orders/:id/tracking", authenticate, async (req, res): Promise<void> => {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }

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
    .where(eq(trackingUpdatesTable.orderId, id))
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
    orderId: id,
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

// PATCH /orders/:id/status — admin or delivery_partner only;
// delivery partner must be assigned to the order
router.patch("/orders/:id/status", authenticate, async (req, res): Promise<void> => {
  const role = req.user!.role;
  if (role !== "admin" && role !== "delivery_partner") {
    res.status(403).json({ error: "Only admins or delivery partners may update order status" }); return;
  }

  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, params.data.id));
  if (!existing) { res.status(404).json({ error: "Order not found" }); return; }

  // Delivery partner can only update orders assigned to them
  if (role === "delivery_partner" && existing.deliveryPartnerId !== req.user!.id) {
    res.status(403).json({ error: "You are not assigned to this order" }); return;
  }

  const [order] = await db.update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.id)).returning();

  await db.insert(trackingUpdatesTable).values({
    orderId: order.id,
    status: parsed.data.status,
    note: (parsed.data as { note?: string }).note ?? null,
    updatedBy: req.user!.name,
  });

  const result = await buildOrderResponse(order);
  res.json(result);
});

// PATCH /orders/:id/assign-delivery — admin only; assigns a delivery partner
router.patch("/orders/:id/assign-delivery", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = AssignDeliveryPartnerParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = AssignDeliveryPartnerBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [order] = await db.update(ordersTable)
    .set({ deliveryPartnerId: parsed.data.deliveryPartnerId })
    .where(eq(ordersTable.id, params.data.id)).returning();
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }

  await db.insert(trackingUpdatesTable).values({
    orderId: order.id,
    status: "assigned",
    note: "Delivery partner assigned",
    updatedBy: req.user!.name,
  });

  const result = await buildOrderResponse(order);
  res.json(result);
});

export default router;
