import { Router, type IRouter } from "express";
import { eq, or, and, desc, sql } from "drizzle-orm";
import { db, chatMessagesTable, usersTable } from "@workspace/db";
import { authenticate, requireRole } from "../middlewares/authenticate";
import { SendChatMessageBody } from "@workspace/api-zod";

const router: IRouter = Router();

function formatMsg(m: typeof chatMessagesTable.$inferSelect) {
  return {
    id: m.id,
    senderId: m.senderId,
    senderName: m.senderName,
    senderRole: m.senderRole,
    recipientId: m.recipientId ?? null,
    recipientRole: m.recipientRole ?? null,
    chatType: m.chatType,
    message: m.message,
    isRead: m.isRead,
    createdAt: m.createdAt.toISOString(),
  };
}

// Get chat messages for current user/wholesale
// - user/wholesale: their own messages
// - delivery_partner: only delivery_support messages where they are recipient or sender
// - admin: returns admin_support messages only
router.get("/chat/messages", authenticate, async (req, res): Promise<void> => {
  const userId = req.user!.id;
  const role = req.user!.role;
  let msgs;

  if (role === "admin") {
    msgs = await db.select().from(chatMessagesTable)
      .where(eq(chatMessagesTable.chatType, "admin_support"))
      .orderBy(chatMessagesTable.createdAt);
  } else if (role === "delivery_partner") {
    msgs = await db.select().from(chatMessagesTable)
      .where(and(
        eq(chatMessagesTable.chatType, "delivery_support"),
        or(eq(chatMessagesTable.senderId, userId), eq(chatMessagesTable.recipientId, userId))
      ))
      .orderBy(chatMessagesTable.createdAt);
  } else {
    // user or wholesale — return their own messages (both types)
    msgs = await db.select().from(chatMessagesTable)
      .where(or(eq(chatMessagesTable.senderId, userId), eq(chatMessagesTable.recipientId, userId)))
      .orderBy(chatMessagesTable.createdAt);
  }

  res.json(msgs.map(formatMsg));
});

router.post("/chat/messages", authenticate, async (req, res): Promise<void> => {
  const { message, recipientId, chatType } = req.body;
  if (!message || typeof message !== "string") {
    res.status(400).json({ error: "message is required" }); return;
  }

  const type: string = (chatType === "delivery_support") ? "delivery_support" : "admin_support";

  const [msg] = await db.insert(chatMessagesTable).values({
    senderId: req.user!.id,
    senderName: req.user!.name,
    senderRole: req.user!.role,
    recipientId: recipientId ?? null,
    chatType: type,
    message,
  }).returning();

  res.status(201).json(formatMsg(msg));
});

// Admin: list all chat threads (admin_support only)
router.get("/chat/threads", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const users = await db.select({ id: usersTable.id, name: usersTable.name, role: usersTable.role }).from(usersTable)
    .where(or(eq(usersTable.role, "user"), eq(usersTable.role, "wholesale")));

  const threads = [];
  for (const u of users) {
    const [last] = await db.select().from(chatMessagesTable)
      .where(and(
        eq(chatMessagesTable.chatType, "admin_support"),
        or(eq(chatMessagesTable.senderId, u.id), eq(chatMessagesTable.recipientId, u.id))
      ))
      .orderBy(desc(chatMessagesTable.createdAt)).limit(1);

    if (last) {
      const unread = await db.select({ count: sql<number>`count(*)` }).from(chatMessagesTable)
        .where(and(
          eq(chatMessagesTable.chatType, "admin_support"),
          eq(chatMessagesTable.senderId, u.id)
        ));
      threads.push({
        userId: u.id,
        userName: u.name,
        userRole: u.role,
        lastMessage: last.message,
        unreadCount: Number(unread[0]?.count ?? 0),
        updatedAt: last.createdAt.toISOString(),
      });
    }
  }
  res.json(threads);
});

// Admin: get messages for a specific user thread (admin_support only)
router.get("/chat/threads/:userId", authenticate, requireRole("admin"), async (req, res): Promise<void> => {
  const userId = parseInt(String(req.params.userId), 10);
  if (isNaN(userId)) { res.status(400).json({ error: "Invalid userId" }); return; }

  const msgs = await db.select().from(chatMessagesTable)
    .where(and(
      eq(chatMessagesTable.chatType, "admin_support"),
      or(eq(chatMessagesTable.senderId, userId), eq(chatMessagesTable.recipientId, userId))
    ))
    .orderBy(chatMessagesTable.createdAt);

  res.json(msgs.map(formatMsg));
});

export default router;
