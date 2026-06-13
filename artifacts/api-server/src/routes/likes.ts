import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, productLikesTable, productsTable, productVariantsTable, categoriesTable } from "@workspace/db";
import { authenticate } from "../middlewares/authenticate";

const router: IRouter = Router();

// GET /likes — get all liked product ids for current user
router.get("/likes", authenticate, async (req, res): Promise<void> => {
  const likes = await db.select().from(productLikesTable).where(eq(productLikesTable.userId, req.user!.id));
  res.json(likes.map((l) => l.productId));
});

// GET /wishlist — get liked products with full data
router.get("/wishlist", authenticate, async (req, res): Promise<void> => {
  const likes = await db.select().from(productLikesTable).where(eq(productLikesTable.userId, req.user!.id));
  if (likes.length === 0) { res.json([]); return; }

  const productIds = likes.map((l) => l.productId);
  const products = await db.select().from(productsTable)
    .where(eq(productsTable.id, productIds[0])); // will handle properly below

  // Fetch all liked products
  const allProducts = [];
  for (const pid of productIds) {
    const [p] = await db.select().from(productsTable).where(eq(productsTable.id, pid));
    if (p) {
      const variants = await db.select().from(productVariantsTable).where(eq(productVariantsTable.productId, p.id));
      const [cat] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, p.categoryId));
      allProducts.push({
        id: p.id,
        name: p.name,
        description: p.description ?? null,
        categoryId: p.categoryId,
        categoryName: cat?.name ?? null,
        price: Number(p.price),
        discountPrice: p.discountPrice != null ? Number(p.discountPrice) : null,
        stock: p.stock,
        images: p.images,
        rating: p.rating != null ? Number(p.rating) : null,
        variants: variants.map((v) => ({ id: v.id, color: v.color, size: v.size ?? null, price: Number(v.price), discountPrice: v.discountPrice != null ? Number(v.discountPrice) : null, stock: v.stock, images: v.images })),
        likedAt: likes.find((l) => l.productId === p.id)?.createdAt.toISOString(),
      });
    }
  }
  res.json(allProducts);
});

// POST /likes/:productId — like a product
router.post("/likes/:productId", authenticate, async (req, res): Promise<void> => {
  const productId = parseInt(req.params.productId, 10);
  if (isNaN(productId)) { res.status(400).json({ error: "Invalid product id" }); return; }

  const [product] = await db.select({ id: productsTable.id }).from(productsTable).where(eq(productsTable.id, productId));
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }

  const existing = await db.select().from(productLikesTable)
    .where(and(eq(productLikesTable.productId, productId), eq(productLikesTable.userId, req.user!.id)));

  if (existing.length > 0) {
    res.json({ liked: true, message: "Already liked" }); return;
  }

  await db.insert(productLikesTable).values({ productId, userId: req.user!.id });
  res.status(201).json({ liked: true });
});

// DELETE /likes/:productId — unlike a product
router.delete("/likes/:productId", authenticate, async (req, res): Promise<void> => {
  const productId = parseInt(req.params.productId, 10);
  if (isNaN(productId)) { res.status(400).json({ error: "Invalid product id" }); return; }

  await db.delete(productLikesTable)
    .where(and(eq(productLikesTable.productId, productId), eq(productLikesTable.userId, req.user!.id)));

  res.json({ liked: false });
});

export default router;
