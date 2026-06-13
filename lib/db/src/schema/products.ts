import { pgTable, text, serial, timestamp, boolean, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  categoryId: integer("category_id").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  discountPrice: numeric("discount_price", { precision: 10, scale: 2 }),
  wholesalePrice: numeric("wholesale_price", { precision: 10, scale: 2 }),
  stock: integer("stock").notNull().default(0),
  images: text("images").array().notNull().default([]),
  showInShowcase: boolean("show_in_showcase").notNull().default(true),
  showInUserPanel: boolean("show_in_user_panel").notNull().default(true),
  showInWholesale: boolean("show_in_wholesale").notNull().default(false),
  codAvailable: boolean("cod_available").notNull().default(true),
  onSale: boolean("on_sale").notNull().default(false),
  discountPercent: numeric("discount_percent", { precision: 5, scale: 2 }),
  rating: numeric("rating", { precision: 3, scale: 2 }),
  moq: integer("moq").default(1),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const productVariantsTable = pgTable("product_variants", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  color: text("color").notNull(),
  colorCode: text("color_code"),
  size: text("size"),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  discountPrice: numeric("discount_price", { precision: 10, scale: 2 }),
  wholesalePrice: numeric("wholesale_price", { precision: 10, scale: 2 }),
  stock: integer("stock").notNull().default(0),
  images: text("images").array().notNull().default([]),
  sku: text("sku"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertVariantSchema = createInsertSchema(productVariantsTable).omit({ id: true, createdAt: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
export type ProductVariant = typeof productVariantsTable.$inferSelect;
