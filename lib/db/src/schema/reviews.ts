import { pgTable, text, serial, timestamp, boolean, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productReviewsTable = pgTable("product_reviews", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  userId: integer("user_id").notNull(),
  orderId: integer("order_id"),
  rating: numeric("rating", { precision: 2, scale: 1 }).notNull(),
  title: text("title"),
  body: text("body"),
  images: text("images").array().notNull().default([]),
  videos: text("videos").array().notNull().default([]),
  isApproved: boolean("is_approved").notNull().default(false),
  isVisible: boolean("is_visible").notNull().default(true),
  isTestimonial: boolean("is_testimonial").notNull().default(false),
  isVerifiedPurchase: boolean("is_verified_purchase").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const productLikesTable = pgTable("product_likes", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  userId: integer("user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProductReviewSchema = createInsertSchema(productReviewsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertProductLikeSchema = createInsertSchema(productLikesTable).omit({ id: true, createdAt: true });
export type ProductReview = typeof productReviewsTable.$inferSelect;
export type ProductLike = typeof productLikesTable.$inferSelect;
export type InsertProductReview = z.infer<typeof insertProductReviewSchema>;
