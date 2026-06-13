import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, wholesaleApplicationsTable, usersTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import { CreateWholesaleApplicationBody, ApproveWholesaleApplicationBody, ApproveWholesaleApplicationParams, RejectWholesaleApplicationParams } from "@workspace/api-zod";
import { hashPassword } from "../lib/auth";
import crypto from "crypto";

const router: IRouter = Router();

function formatApp(a: typeof wholesaleApplicationsTable.$inferSelect) {
  return {
    id: a.id,
    businessName: a.businessName,
    applicantName: a.applicantName,
    email: a.email,
    phone: a.phone,
    businessDescription: a.businessDescription ?? null,
    status: a.status,
    token: a.token,
    generatedEmail: a.generatedEmail ?? null,
    createdAt: a.createdAt.toISOString(),
  };
}

router.get("/wholesale-applications", authenticate, requireRole("admin"), async (_req, res): Promise<void> => {
  const apps = await db.select().from(wholesaleApplicationsTable).orderBy(wholesaleApplicationsTable.createdAt);
  res.json(apps.map(formatApp));
});

router.post("/wholesale-applications", async (req, res): Promise<void> => {
  const parsed = CreateWholesaleApplicationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const token = crypto.randomBytes(16).toString("hex").toUpperCase().slice(0, 12);
  const [app] = await db.insert(wholesaleApplicationsTable).values({
    ...parsed.data,
    token,
  }).returning();
  res.status(201).json(formatApp(app));
});

router.patch("/wholesale-applications/:id/approve", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = ApproveWholesaleApplicationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const parsed = ApproveWholesaleApplicationBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [app] = await db.select().from(wholesaleApplicationsTable).where(eq(wholesaleApplicationsTable.id, params.data.id));
  if (!app) { res.status(404).json({ error: "Application not found" }); return; }

  const passwordHash = await hashPassword(parsed.data.generatedPassword);
  await db.insert(usersTable).values({
    name: app.applicantName,
    email: parsed.data.generatedEmail,
    passwordHash,
    phone: app.phone,
    role: "wholesale",
    businessName: app.businessName,
    businessDescription: app.businessDescription ?? null,
  });

  const [updated] = await db.update(wholesaleApplicationsTable).set({
    status: "approved",
    generatedEmail: parsed.data.generatedEmail,
  }).where(eq(wholesaleApplicationsTable.id, params.data.id)).returning();
  res.json(formatApp(updated));
});

router.patch("/wholesale-applications/:id/reject", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const params = RejectWholesaleApplicationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const [updated] = await db.update(wholesaleApplicationsTable).set({ status: "rejected" }).where(eq(wholesaleApplicationsTable.id, params.data.id)).returning();
  if (!updated) { res.status(404).json({ error: "Application not found" }); return; }
  res.json(formatApp(updated));
});

export default router;
