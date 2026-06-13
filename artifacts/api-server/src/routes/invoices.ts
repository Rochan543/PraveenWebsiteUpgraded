import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, invoicesTable, ordersTable, orderItemsTable, addressesTable, usersTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import { GetInvoiceParams, GenerateInvoiceParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function buildInvoice(orderId: number) {
  const [invoice] = await db.select().from(invoicesTable).where(eq(invoicesTable.orderId, orderId));
  if (!invoice) return null;
  const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, orderId));
  if (!order) return null;
  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, orderId));
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, order.userId));
  const [address] = await db.select().from(addressesTable).where(eq(addressesTable.id, order.addressId));
  const addrStr = address ? `${address.fullName}, ${address.addressLine1}${address.addressLine2 ? ", " + address.addressLine2 : ""}, ${address.city}, ${address.state} - ${address.pincode}` : "";
  return {
    id: invoice.id,
    orderId,
    orderNumber: order.orderNumber,
    invoiceNumber: invoice.invoiceNumber,
    customerName: user?.name ?? "",
    customerEmail: user?.email ?? "",
    customerPhone: user?.phone ?? "",
    shippingAddress: addrStr,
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
    subtotal: Number(order.subtotal),
    discount: Number(order.discount),
    total: Number(order.total),
    status: invoice.status,
    createdAt: invoice.createdAt.toISOString(),
  };
}

router.get("/invoices/:orderId", authenticate, async (req, res): Promise<void> => {
  const params = GetInvoiceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid orderId" }); return; }
  const inv = await buildInvoice(params.data.orderId);
  if (!inv) { res.status(404).json({ error: "Invoice not found" }); return; }
  res.json(inv);
});

router.post("/invoices/:orderId", authenticate, async (req, res): Promise<void> => {
  const params = GenerateInvoiceParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid orderId" }); return; }
  const existing = await db.select().from(invoicesTable).where(eq(invoicesTable.orderId, params.data.orderId));
  if (existing.length > 0) {
    const inv = await buildInvoice(params.data.orderId);
    res.json(inv);
    return;
  }
  const invoiceNumber = `INV-${Date.now().toString().slice(-8)}`;
  await db.insert(invoicesTable).values({ orderId: params.data.orderId, invoiceNumber });
  const inv = await buildInvoice(params.data.orderId);
  res.status(201).json(inv);
});

export default router;
