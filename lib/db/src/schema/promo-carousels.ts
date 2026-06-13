import { pgTable, text, serial, timestamp, boolean, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const promoCodesTable = pgTable("promo_codes", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description"),
  discountType: text("discount_type").notNull().default("percentage"), // percentage | fixed
  discountValue: numeric("discount_value", { precision: 10, scale: 2 }).notNull(),
  minOrderValue: numeric("min_order_value", { precision: 10, scale: 2 }).notNull().default("0"),
  usageLimit: integer("usage_limit"),
  usageCount: integer("usage_count").notNull().default(0),
  expiryDate: timestamp("expiry_date", { withTimezone: true }),
  applicableCategories: integer("applicable_categories").array().notNull().default([]),
  applicableProducts: integer("applicable_products").array().notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const carouselImagesTable = pgTable("carousel_images", {
  id: serial("id").primaryKey(),
  panel: text("panel").notNull(), // public | user | wholesale | flash_sale | festival
  title: text("title"),
  subtitle: text("subtitle"),
  imageUrl: text("image_url").notNull(),
  redirectLink: text("redirect_link"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertPromoCodeSchema = createInsertSchema(promoCodesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCarouselImageSchema = createInsertSchema(carouselImagesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type PromoCode = typeof promoCodesTable.$inferSelect;
export type CarouselImage = typeof carouselImagesTable.$inferSelect;
export type InsertPromoCode = z.infer<typeof insertPromoCodeSchema>;
export type InsertCarouselImage = z.infer<typeof insertCarouselImageSchema>;
