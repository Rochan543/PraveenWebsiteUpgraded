import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const wholesaleApplicationsTable = pgTable("wholesale_applications", {
  id: serial("id").primaryKey(),
  businessName: text("business_name").notNull(),
  applicantName: text("applicant_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  businessDescription: text("business_description"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  token: text("token").notNull().unique(),
  generatedEmail: text("generated_email"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertWholesaleApplicationSchema = createInsertSchema(wholesaleApplicationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertWholesaleApplication = z.infer<typeof insertWholesaleApplicationSchema>;
export type WholesaleApplication = typeof wholesaleApplicationsTable.$inferSelect;
