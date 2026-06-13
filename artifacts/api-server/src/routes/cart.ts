import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, cartItemsTable, productsTable, productVariantsTable } from "@workspace/db";
import { authenticate } from "../middlewares/authenticate";
import { AddCartItemBody, UpdateCartItemBody, UpdateCartItemParams, RemoveCartItemParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function getCartForUser(userId: number) {
  const items = await db.select().from(cartItemsTable).where(eq(cartItemsTable.userId, userId));
  const cartItems = [];
  let subtotal = 0;
  let discount = 0;

  for (const item of items) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, item.productId));
    if (!product) continue;
    let price = Number(product.price);
    let discountPrice: number | null = product.discountPrice != null ? Number(product.discountPrice) : null;
    let productImage = product.images[0] ?? null;
    let variantColor: string | null = null;

    if (item.variantId) {
      const [variant] = await db.select().from(productVariantsTable).where(eq(productVariantsTable.id, item.variantId));
      if (variant) {
        price = Number(variant.price);
        discountPrice = variant.discountPrice != null ? Number(variant.discountPrice) : null;
        if (variant.images.length > 0) productImage = variant.images[0];
        variantColor = variant.color;
      }
    }

    const effectivePrice = discountPrice ?? price;
    subtotal += price * item.quantity;
    discount += (price - effectivePrice) * item.quantity;

    cartItems.push({
      id: item.id,
      productId: item.productId,
      productName: product.name,
      productImage,
      variantId: item.variantId ?? null,
      variantColor,
      quantity: item.quantity,
      price,
      discountPrice,
    });
  }

  return { items: cartItems, subtotal, discount, total: subtotal - discount };
}

router.get("/cart", authenticate, async (req, res): Promise<void> => {
  const cart = await getCartForUser(req.user!.id);
  res.json(cart);
});

router.post("/cart/items", authenticate, async (req, res): Promise<void> => {
  const parsed = AddCartItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const existing = await db.select().from(cartItemsTable).where(
    and(
      eq(cartItemsTable.userId, req.user!.id),
      eq(cartItemsTable.productId, parsed.data.productId),
    )
  );

  if (existing.length > 0) {
    await db.update(cartItemsTable).set({ quantity: existing[0].quantity + parsed.data.quantity }).where(eq(cartItemsTable.id, existing[0].id));
  } else {
    await db.insert(cartItemsTable).values({
      userId: req.user!.id,
      productId: parsed.data.productId,
      variantId: parsed.data.variantId ?? null,
      quantity: parsed.data.quantity,
    });
  }

  const cart = await getCartForUser(req.user!.id);
  res.status(201).json(cart);
});

router.patch("/cart/items/:id", authenticate, async (req, res): Promise<void> => {
  const params = UpdateCartItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateCartItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  if (parsed.data.quantity <= 0) {
    await db.delete(cartItemsTable).where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, req.user!.id)));
  } else {
    await db.update(cartItemsTable).set({ quantity: parsed.data.quantity }).where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, req.user!.id)));
  }

  const cart = await getCartForUser(req.user!.id);
  res.json(cart);
});

router.delete("/cart/items/:id", authenticate, async (req, res): Promise<void> => {
  const params = RemoveCartItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(cartItemsTable).where(and(eq(cartItemsTable.id, params.data.id), eq(cartItemsTable.userId, req.user!.id)));
  const cart = await getCartForUser(req.user!.id);
  res.json(cart);
});

router.delete("/cart", authenticate, async (req, res): Promise<void> => {
  await db.delete(cartItemsTable).where(eq(cartItemsTable.userId, req.user!.id));
  res.sendStatus(204);
});

export default router;
