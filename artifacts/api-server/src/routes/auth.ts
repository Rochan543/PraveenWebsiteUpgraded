import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { hashPassword, comparePassword, signToken } from "../lib/auth";
import { authenticate } from "../middlewares/authenticate";
import { authLimiter } from "../middlewares/rateLimiter";
import {
  RegisterUserBody,
  LoginUserBody,
  LoginAdminBody,
  LoginWholesaleBody,
  LoginDeliveryBody,
  ChangePasswordBody,
  ResetUserPasswordBody,
  UpdateProfileBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatUser(u: typeof usersTable.$inferSelect) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone ?? null,
    role: u.role,
    profileImage: u.profileImage ?? null,
    businessName: u.businessName ?? null,
    businessDescription: u.businessDescription ?? null,
    createdAt: u.createdAt.toISOString(),
  };
}

async function loginByRole(req: any, res: any, role: string): Promise<void> {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
  if (!user || user.role !== role) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await comparePassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = signToken({ id: user.id, email: user.email, role: user.role, name: user.name });
  res.json({ token, user: formatUser(user) });
}

router.post("/auth/register", authLimiter, async (req, res): Promise<void> => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
  if (existing) {
    res.status(409).json({ error: "Email already registered" });
    return;
  }
  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db.insert(usersTable).values({
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash,
    phone: parsed.data.phone,
    role: "user",
  }).returning();
  const token = signToken({ id: user.id, email: user.email, role: user.role, name: user.name });
  res.status(201).json({ token, user: formatUser(user) });
});

router.post("/auth/login", authLimiter, async (req, res): Promise<void> => {
  const parsed = LoginUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, parsed.data.email));
  if (!user || (user.role !== "user" && user.role !== "wholesale")) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await comparePassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = signToken({ id: user.id, email: user.email, role: user.role, name: user.name });
  res.json({ token, user: formatUser(user) });
});

router.post("/auth/admin-login", authLimiter, async (req, res): Promise<void> => {
  await loginByRole(req, res, "admin");
});

router.post("/auth/wholesale-login", authLimiter, async (req, res): Promise<void> => {
  await loginByRole(req, res, "wholesale");
});

router.post("/auth/delivery-login", authLimiter, async (req, res): Promise<void> => {
  await loginByRole(req, res, "delivery_partner");
});

router.get("/auth/me", authenticate, async (req, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json(formatUser(user));
});

router.post("/auth/change-password", authenticate, async (req, res): Promise<void> => {
  const parsed = ChangePasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.id));
  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  const valid = await comparePassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Current password is incorrect" });
    return;
  }
  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.id, req.user!.id));
  res.json({ message: "Password changed successfully" });
});

router.post("/auth/reset-password", authenticate, async (req, res): Promise<void> => {
  const parsed = ResetUserPasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (req.user!.role !== "admin") {
    res.status(403).json({ error: "Admin only" });
    return;
  }
  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.id, parsed.data.userId));
  res.json({ message: "Password reset successfully" });
});

router.patch("/auth/profile", authenticate, async (req, res): Promise<void> => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const update: Partial<typeof usersTable.$inferInsert> = {};
  if (parsed.data.name != null) update.name = parsed.data.name;
  if (parsed.data.phone != null) update.phone = parsed.data.phone;
  if (parsed.data.profileImage != null) update.profileImage = parsed.data.profileImage;
  if (parsed.data.businessName != null) update.businessName = parsed.data.businessName;
  if (parsed.data.businessDescription != null) update.businessDescription = parsed.data.businessDescription;
  const [user] = await db.update(usersTable).set(update).where(eq(usersTable.id, req.user!.id)).returning();
  res.json(formatUser(user));
});

export default router;
