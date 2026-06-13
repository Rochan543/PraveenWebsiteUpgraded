import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const invoicesTable = pgTable("invoices", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().unique(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  status: text("status").notNull().default("generated"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const trackingUpdatesTable = pgTable("tracking_updates", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  status: text("status").notNull(),
  note: text("note"),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const returnsTable = pgTable("returns", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  userId: integer("user_id").notNull(),
  productId: integer("product_id"),
  reason: text("reason").notNull(),
  description: text("description"),
  issueType: text("issue_type"), // damaged | wrong_item | quality | not_as_described | other
  imageProof: text("image_proof").array().notNull().default([]),
  preferredResolution: text("preferred_resolution"), // refund | replacement | store_credit
  deliveryPartnerId: integer("delivery_partner_id"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected | assigned | picked | completed
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertInvoiceSchema = createInsertSchema(invoicesTable).omit({ id: true, createdAt: true });
export const insertTrackingSchema = createInsertSchema(trackingUpdatesTable).omit({ id: true });
export const insertReturnSchema = createInsertSchema(returnsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type Invoice = typeof invoicesTable.$inferSelect;
export type TrackingUpdate = typeof trackingUpdatesTable.$inferSelect;
export type Return = typeof returnsTable.$inferSelect;
