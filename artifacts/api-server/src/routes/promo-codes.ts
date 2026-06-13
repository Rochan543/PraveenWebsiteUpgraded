import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, promoCodesTable, productsTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";

const router: IRouter = Router();

function formatPromo(p: typeof promoCodesTable.$inferSelect) {
  return {
    id: p.id,
    code: p.code,
    description: p.description ?? null,
    discountType: p.discountType,
    discountValue: Number(p.discountValue),
    minOrderValue: Number(p.minOrderValue),
    usageLimit: p.usageLimit ?? null,
    usageCount: p.usageCount,
    expiryDate: p.expiryDate ? p.expiryDate.toISOString() : null,
    applicableCategories: p.applicableCategories,
    applicableProducts: p.applicableProducts,
    isActive: p.isActive,
    createdAt: p.createdAt.toISOString(),
  };
}

// Validate a promo code (any authenticated user — called during checkout flow)
router.get("/promo-codes/validate", authenticate, async (req, res): Promise<void> => {
  const { code, cartTotal, items } = req.query;
  if (!code || typeof code !== "string") {
    res.status(400).json({ error: "code is required" }); return;
  }
  const total = parseFloat(String(cartTotal ?? "0"));
  const cartItems: Array<{ productId: number; categoryId?: number }> = [];
  try {
    if (items && typeof items === "string") {
      const parsed = JSON.parse(items);
      if (Array.isArray(parsed)) cartItems.push(...parsed);
    }
  } catch { }

  const [promo] = await db.select().from(promoCodesTable)
    .where(and(eq(promoCodesTable.code, code.toUpperCase()), eq(promoCodesTable.isActive, true)));

  if (!promo) {
    res.status(404).json({ valid: false, error: "Invalid promo code" }); return;
  }
  if (promo.expiryDate && new Date(promo.expiryDate) < new Date()) {
    res.status(400).json({ valid: false, error: "Promo code has expired" }); return;
  }
  if (promo.usageLimit != null && promo.usageCount >= promo.usageLimit) {
    res.status(400).json({ valid: false, error: "Promo code usage limit reached" }); return;
  }
  if (total < Number(promo.minOrderValue)) {
    res.status(400).json({ valid: false, error: `Minimum order value ₹${promo.minOrderValue} required` }); return;
  }

  if (promo.applicableProducts.length > 0 || promo.applicableCategories.length > 0) {
    let applicable = false;
    for (const item of cartItems) {
      if (promo.applicableProducts.includes(item.productId)) { applicable = true; break; }
      if (item.categoryId && promo.applicableCategories.includes(item.categoryId)) { applicable = true; break; }
      if (item.productId) {
        const [prod] = await db.select({ categoryId: productsTable.categoryId }).from(productsTable).where(eq(productsTable.id, item.productId));
        if (prod && promo.applicableCategories.includes(prod.categoryId)) { applicable = true; break; }
      }
    }
    if (!applicable) {
      res.status(400).json({ valid: false, error: "Promo code not applicable to items in cart" }); return;
    }
  }

  let discountAmount = 0;
  if (promo.discountType === "percentage") {
    discountAmount = (total * Number(promo.discountValue)) / 100;
  } else {
    discountAmount = Math.min(Number(promo.discountValue), total);
  }

  res.json({
    valid: true,
    promoCodeId: promo.id,
    code: promo.code,
    discountType: promo.discountType,
    discountValue: Number(promo.discountValue),
    discountAmount: Math.round(discountAmount * 100) / 100,
    finalTotal: Math.max(0, total - discountAmount),
  });
});

// Admin CRUD — accessible via both /promo-codes/* and /admin/promo-codes/*
function adminListHandler(router: IRouter, path: string) {
  router.get(path, authenticate, requireRole("admin"), async (_req, res): Promise<void> => {
    const promos = await db.select().from(promoCodesTable).orderBy(promoCodesTable.createdAt);
    res.json(promos.map(formatPromo));
  });
}

function adminCreateHandler(router: IRouter, path: string) {
  router.post(path, authenticate, requireRole("admin"), async (req, res): Promise<void> => {
    const { code, description, discountType, discountValue, minOrderValue, usageLimit, expiryDate, applicableCategories, applicableProducts, isActive } = req.body;
    if (!code || !discountType || discountValue == null) {
      res.status(400).json({ error: "code, discountType, discountValue are required" }); return;
    }
    const [existing] = await db.select().from(promoCodesTable).where(eq(promoCodesTable.code, code.toUpperCase()));
    if (existing) { res.status(409).json({ error: "Promo code already exists" }); return; }

    const [promo] = await db.insert(promoCodesTable).values({
      code: code.toUpperCase(),
      description: description ?? null,
      discountType,
      discountValue: String(discountValue),
      minOrderValue: String(minOrderValue ?? 0),
      usageLimit: usageLimit ?? null,
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      applicableCategories: applicableCategories ?? [],
      applicableProducts: applicableProducts ?? [],
      isActive: isActive ?? true,
    }).returning();
    res.status(201).json(formatPromo(promo));
  });
}

adminListHandler(router, "/promo-codes");
adminListHandler(router, "/admin/promo-codes");
adminCreateHandler(router, "/promo-codes");
adminCreateHandler(router, "/admin/promo-codes");

async function applyPromoUpdate(req: any, res: any): Promise<void> {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { code, description, discountType, discountValue, minOrderValue, usageLimit, expiryDate, applicableCategories, applicableProducts, isActive } = req.body;
  const update: Partial<typeof promoCodesTable.$inferInsert> = {};
  if (code != null) update.code = code.toUpperCase();
  if (description !== undefined) update.description = description;
  if (discountType != null) update.discountType = discountType;
  if (discountValue != null) update.discountValue = String(discountValue);
  if (minOrderValue != null) update.minOrderValue = String(minOrderValue);
  if (usageLimit !== undefined) update.usageLimit = usageLimit;
  if (expiryDate !== undefined) update.expiryDate = expiryDate ? new Date(expiryDate) : null;
  if (applicableCategories != null) update.applicableCategories = applicableCategories;
  if (applicableProducts != null) update.applicableProducts = applicableProducts;
  if (isActive != null) update.isActive = isActive;
  const [promo] = await db.update(promoCodesTable).set(update).where(eq(promoCodesTable.id, id)).returning();
  if (!promo) { res.status(404).json({ error: "Promo code not found" }); return; }
  res.json(formatPromo(promo));
}

router.patch("/promo-codes/:id", authenticate, requireRole("admin"), applyPromoUpdate);
router.patch("/admin/promo-codes/:id", authenticate, requireRole("admin"), applyPromoUpdate);

async function applyPromoDelete(req: any, res: any): Promise<void> {
  const id = parseInt(String(req.params.id), 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(promoCodesTable).where(eq(promoCodesTable.id, id));
  res.sendStatus(204);
}

router.delete("/promo-codes/:id", authenticate, requireRole("admin"), applyPromoDelete);
router.delete("/admin/promo-codes/:id", authenticate, requireRole("admin"), applyPromoDelete);

export default router;
