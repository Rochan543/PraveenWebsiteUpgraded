import { Router, type IRouter } from "express";
import { eq, and, ilike, sql, inArray } from "drizzle-orm";
import { db, productsTable, productVariantsTable, categoriesTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import {
  ListProductsQueryParams,
  CreateProductBody,
  GetProductParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getProductWithVariants(id: number) {
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) return null;
  const variants = await db.select().from(productVariantsTable).where(eq(productVariantsTable.productId, id));
  const [cat] = await db.select({ name: categoriesTable.name }).from(categoriesTable).where(eq(categoriesTable.id, product.categoryId));
  return formatProduct(product, variants, cat?.name ?? null);
}

function formatProduct(p: typeof productsTable.$inferSelect, variants: typeof productVariantsTable.$inferSelect[], categoryName: string | null) {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? null,
    categoryId: p.categoryId,
    categoryName,
    price: Number(p.price),
    discountPrice: p.discountPrice != null ? Number(p.discountPrice) : null,
    stock: p.stock,
    images: p.images,
    variants: variants.map((v) => ({
      id: v.id,
      color: v.color,
      colorCode: v.colorCode ?? null,
      size: v.size ?? null,
      price: Number(v.price),
      discountPrice: v.discountPrice != null ? Number(v.discountPrice) : null,
      wholesalePrice: v.wholesalePrice != null ? Number(v.wholesalePrice) : null,
      stock: v.stock,
      images: v.images,
      sku: v.sku ?? null,
      isActive: v.isActive,
    })),
    showInShowcase: p.showInShowcase,
    showInUserPanel: p.showInUserPanel,
    showInWholesale: p.showInWholesale,
    codAvailable: p.codAvailable,
    onSale: p.onSale,
    rating: p.rating != null ? Number(p.rating) : null,
    discountPercent: p.discountPercent != null ? Number(p.discountPercent) : null,
    createdAt: p.createdAt.toISOString(),
  };
}

router.get("/products", async (req, res): Promise<void> => {
  const params = ListProductsQueryParams.safeParse(req.query);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const { categoryId, panel, search, page = 1, limit = 20, onSale } = params.data;

  const conditions = [];
  if (categoryId) conditions.push(eq(productsTable.categoryId, categoryId));
  if (panel === "showcase") conditions.push(eq(productsTable.showInShowcase, true));
  if (panel === "user") conditions.push(eq(productsTable.showInUserPanel, true));
  if (panel === "wholesale") conditions.push(eq(productsTable.showInWholesale, true));
  if (search) conditions.push(ilike(productsTable.name, `%${search}%`));
  if (onSale) conditions.push(eq(productsTable.onSale, true));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (Number(page) - 1) * Number(limit);

  const [products, totalResult] = await Promise.all([
    db.select().from(productsTable).where(where).limit(Number(limit)).offset(offset).orderBy(productsTable.createdAt),
    db.select({ count: sql<number>`count(*)` }).from(productsTable).where(where),
  ]);

  const productIds = products.map((p) => p.id);
  const variants = productIds.length > 0
    ? await db.select().from(productVariantsTable).where(inArray(productVariantsTable.productId, productIds))
    : [];
  const catIds = [...new Set(products.map((p) => p.categoryId))];
  const cats = catIds.length > 0 ? await db.select().from(categoriesTable).where(inArray(categoriesTable.id, catIds)) : [];
  const catMap = new Map(cats.map((c) => [c.id, c.name]));
  const variantMap = new Map<number, typeof productVariantsTable.$inferSelect[]>();
  for (const v of variants) {
    if (!variantMap.has(v.productId)) variantMap.set(v.productId, []);
    variantMap.get(v.productId)!.push(v);
  }

  res.json({
    products: products.map((p) => formatProduct(p, variantMap.get(p.id) ?? [], catMap.get(p.categoryId) ?? null)),
    total: Number(totalResult[0]?.count ?? 0),
  });
});

router.get("/products/featured", async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).where(eq(productsTable.onSale, true)).limit(12);
  const productIds = products.map((p) => p.id);
  const variants = productIds.length > 0
    ? await db.select().from(productVariantsTable).where(inArray(productVariantsTable.productId, productIds))
    : [];
  const variantMap = new Map<number, typeof productVariantsTable.$inferSelect[]>();
  for (const v of variants) {
    if (!variantMap.has(v.productId)) variantMap.set(v.productId, []);
    variantMap.get(v.productId)!.push(v);
  }
  res.json(products.map((p) => formatProduct(p, variantMap.get(p.id) ?? [], null)));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const product = await getProductWithVariants(params.data.id);
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }
  res.json(product);
});

router.post("/products", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { variants, ...productData } = parsed.data;
  const [product] = await db.insert(productsTable).values({
    name: productData.name,
    description: productData.description ?? null,
    categoryId: productData.categoryId,
    price: String(productData.price),
    discountPrice: productData.discountPrice != null ? String(productData.discountPrice) : null,
    stock: productData.stock,
    images: productData.images ?? [],
    showInShowcase: productData.showInShowcase ?? true,
    showInUserPanel: productData.showInUserPanel ?? true,
    showInWholesale: productData.showInWholesale ?? false,
    codAvailable: productData.codAvailable ?? true,
    onSale: productData.onSale ?? false,
    discountPercent: productData.discountPercent != null ? String(productData.discountPercent) : null,
  }).returning();

  if (variants && variants.length > 0) {
    await db.insert(productVariantsTable).values(variants.map((v: any) => ({
      productId: product.id,
      color: v.color,
      colorCode: v.colorCode ?? null,
      size: v.size ?? null,
      price: String(v.price),
      discountPrice: v.discountPrice != null ? String(v.discountPrice) : null,
      wholesalePrice: v.wholesalePrice != null ? String(v.wholesalePrice) : null,
      stock: v.stock,
      images: v.images ?? [],
      sku: v.sku ?? null,
      isActive: v.isActive !== false,
    })));
  }

  const result = await getProductWithVariants(product.id);
  res.status(201).json(result);
});

router.put("/products/:id", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateProductBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { variants, ...productData } = parsed.data;
  const update: Partial<typeof productsTable.$inferInsert> = {};
  if (productData.name != null) update.name = productData.name;
  if (productData.description != null) update.description = productData.description;
  if (productData.categoryId != null) update.categoryId = productData.categoryId;
  if (productData.price != null) update.price = String(productData.price);
  if (productData.discountPrice != null) update.discountPrice = String(productData.discountPrice);
  if (productData.stock != null) update.stock = productData.stock;
  if (productData.images != null) update.images = productData.images;
  if (productData.showInShowcase != null) update.showInShowcase = productData.showInShowcase;
  if (productData.showInUserPanel != null) update.showInUserPanel = productData.showInUserPanel;
  if (productData.showInWholesale != null) update.showInWholesale = productData.showInWholesale;
  if (productData.codAvailable != null) update.codAvailable = productData.codAvailable;
  if (productData.onSale != null) update.onSale = productData.onSale;
  if (productData.discountPercent != null) update.discountPercent = String(productData.discountPercent);

  const [product] = await db.update(productsTable).set(update).where(eq(productsTable.id, params.data.id)).returning();
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }

  if (variants != null) {
    await db.delete(productVariantsTable).where(eq(productVariantsTable.productId, params.data.id));
    if (variants.length > 0) {
      await db.insert(productVariantsTable).values(variants.map((v: any) => ({
        productId: params.data.id,
        color: v.color,
        colorCode: v.colorCode ?? null,
        size: v.size ?? null,
        price: String(v.price),
        discountPrice: v.discountPrice != null ? String(v.discountPrice) : null,
        wholesalePrice: v.wholesalePrice != null ? String(v.wholesalePrice) : null,
        stock: v.stock,
        images: v.images ?? [],
        sku: v.sku ?? null,
        isActive: v.isActive !== false,
      })));
    }
  }

  const result = await getProductWithVariants(params.data.id);
  res.json(result);
});

router.delete("/products/:id", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(productVariantsTable).where(eq(productVariantsTable.productId, params.data.id));
  await db.delete(productsTable).where(eq(productsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
