import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, addressesTable } from "@workspace/db";
import { authenticate } from "../middlewares/authenticate";
import { CreateAddressBody, UpdateAddressBody, UpdateAddressParams, DeleteAddressParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatAddress(a: typeof addressesTable.$inferSelect) {
  return {
    id: a.id,
    fullName: a.fullName,
    phone: a.phone,
    addressLine1: a.addressLine1,
    addressLine2: a.addressLine2 ?? null,
    city: a.city,
    state: a.state,
    pincode: a.pincode,
    isDefault: a.isDefault,
  };
}

router.get("/addresses", authenticate, async (req, res): Promise<void> => {
  const addrs = await db.select().from(addressesTable).where(eq(addressesTable.userId, req.user!.id));
  res.json(addrs.map(formatAddress));
});

router.post("/addresses", authenticate, async (req, res): Promise<void> => {
  const parsed = CreateAddressBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  if (parsed.data.isDefault) {
    await db.update(addressesTable).set({ isDefault: false }).where(eq(addressesTable.userId, req.user!.id));
  }
  const [addr] = await db.insert(addressesTable).values({ ...parsed.data, userId: req.user!.id }).returning();
  res.status(201).json(formatAddress(addr));
});

router.put("/addresses/:id", authenticate, async (req, res): Promise<void> => {
  const params = UpdateAddressParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = UpdateAddressBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  if (parsed.data.isDefault) {
    await db.update(addressesTable).set({ isDefault: false }).where(eq(addressesTable.userId, req.user!.id));
  }
  const [addr] = await db.update(addressesTable).set(parsed.data).where(and(eq(addressesTable.id, params.data.id), eq(addressesTable.userId, req.user!.id))).returning();
  if (!addr) { res.status(404).json({ error: "Address not found" }); return; }
  res.json(formatAddress(addr));
});

router.delete("/addresses/:id", authenticate, async (req, res): Promise<void> => {
  const params = DeleteAddressParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(addressesTable).where(and(eq(addressesTable.id, params.data.id), eq(addressesTable.userId, req.user!.id)));
  res.sendStatus(204);
});

export default router;
