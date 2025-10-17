import { sql } from "drizzle-orm";
import { pgTable, pgEnum, varchar, integer, decimal, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ==================== Enums ====================
export const productStatusEnum = pgEnum("product_status", ["بالمخزن", "قيد التوصيل"]);
export const userRoleEnum = pgEnum("user_role", ["صاحب", "عامل"]);

// ==================== المنتجات (Products) ====================
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  qty: integer("qty").notNull().default(0),
  costPrice: decimal("cost_price", { precision: 10, scale: 2 }).notNull().default("0"),
  salePrice: decimal("sale_price", { precision: 10, scale: 2 }).notNull().default("0"),
  img: text("img").default("https://via.placeholder.com/200"),
  status: productStatusEnum("status").notNull().default("بالمخزن"),
  minAlert: integer("min_alert").notNull().default(50),
  expectedArrival: text("expected_arrival"),
});

export const insertProductSchema = createInsertSchema(products, {
  qty: z.number().min(0, "الكمية يجب أن تكون صفر أو أكثر"),
  costPrice: z.number().min(0, "السعر الأصلي يجب أن يكون صفر أو أكثر"),
  salePrice: z.number().min(0, "سعر البيع يجب أن يكون صفر أو أكثر"),
  minAlert: z.number().min(0).default(50),
  expectedArrival: z.string().optional(),
}).omit({ id: true });

export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;

// ==================== المستخدمين (Users) ====================
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: userRoleEnum("role").notNull().default("عامل"),
});

export const insertUserSchema = createInsertSchema(users, {
  username: z.string().min(3, "اسم المستخدم يجب أن يكون 3 أحرف على الأقل"),
  password: z.string().min(4, "كلمة المرور يجب أن تكون 4 أحرف على الأقل"),
}).omit({ id: true });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

// ==================== المعاملات (Transactions) ====================
export const transactions = pgTable("transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull(),
  type: text("type").notNull().default("بيع"),
  product: text("product").notNull(),
  qty: integer("qty").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  profit: decimal("profit", { precision: 10, scale: 2 }).notNull(),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0"),
  gift: text("gift").default(""),
  giftQty: integer("gift_qty").default(0),
});

export const insertTransactionSchema = createInsertSchema(transactions, {
  date: z.string().optional(),
  qty: z.number().min(1),
  price: z.number(),
  totalPrice: z.number(),
  profit: z.number(),
  discount: z.number().default(0),
}).omit({ id: true });

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

// ==================== الربح الأسبوعي (Weekly Profit) ====================
export const weeklyProfit = pgTable("weekly_profit", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  week: text("week").notNull(),
  profit: decimal("profit", { precision: 10, scale: 2 }).notNull(),
});

export const insertWeeklyProfitSchema = createInsertSchema(weeklyProfit, {
  profit: z.number(),
}).omit({ id: true });

export type WeeklyProfit = typeof weeklyProfit.$inferSelect;
export type InsertWeeklyProfit = z.infer<typeof insertWeeklyProfitSchema>;

// ==================== القطع التالفة (Damaged Items) ====================
export const damagedItems = pgTable("damaged_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  qty: integer("qty").notNull(),
  date: text("date").notNull(),
});

export const insertDamagedItemSchema = createInsertSchema(damagedItems, {
  qty: z.number().min(1),
}).omit({ id: true });

export type DamagedItem = typeof damagedItems.$inferSelect;
export type InsertDamagedItem = z.infer<typeof insertDamagedItemSchema>;

// ==================== البكجات (Bundles) ====================
export const bundles = pgTable("bundles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  items: text("items").notNull(), // JSON string of BundleItem[]
  bundlePrice: decimal("bundle_price", { precision: 10, scale: 2 }).notNull(),
});

// Helper types for bundle items
export const bundleItemSchema = z.object({
  productId: z.string(),
  qty: z.number().min(1),
});

export type BundleItem = z.infer<typeof bundleItemSchema>;

export const insertBundleSchema = createInsertSchema(bundles, {
  name: z.string().min(1, "اسم البكج مطلوب"),
  bundlePrice: z.number().min(0, "سعر البكج يجب أن يكون صفر أو أكثر"),
}).omit({ id: true });

export type Bundle = typeof bundles.$inferSelect;
export type InsertBundle = z.infer<typeof insertBundleSchema>;

// ==================== إحصائيات المبيعات (Sales Statistics) ====================
export type SalesStatItem = {
  name: string;
  qty: number;
  rank: number;
};

// ==================== تقرير تكلفة المخزون (Inventory Cost Report) ====================
export type InventoryCostReport = {
  total: number;
  items: Array<{
    name: string;
    qty: number;
    costPrice: number;
    totalCost: number;
  }>;
};
