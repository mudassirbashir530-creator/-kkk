import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Import auth models to ensure they are available
export * from "./models/auth";
import { users } from "./models/auth";

// === TABLE DEFINITIONS ===

export const stores = pgTable("stores", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  sellerId: text("seller_id").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  accessTokenExpiresAt: timestamp("access_token_expires_at").notNull(),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at").notNull(),
  region: text("region").default("PK").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  storeId: integer("store_id").notNull().references(() => stores.id),
  darazOrderId: text("daraz_order_id").notNull(),
  orderNumber: text("order_number").notNull(),
  price: text("price").notNull(),
  paymentMethod: text("payment_method"),
  status: text("status").notNull(),
  itemsCount: integer("items_count").default(0),
  items: jsonb("items").$type<any[]>().default([]),
  shippingInfo: jsonb("shipping_info").$type<any>().default({}),
  syncedAt: timestamp("synced_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === RELATIONS ===

export const storesRelations = relations(stores, ({ one, many }) => ({
  user: one(users, {
    fields: [stores.userId],
    references: [users.id],
  }),
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  store: one(stores, {
    fields: [orders.storeId],
    references: [stores.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertStoreSchema = createInsertSchema(stores).omit({ 
  id: true, 
  userId: true, 
  createdAt: true, 
  updatedAt: true 
});

export const insertOrderSchema = createInsertSchema(orders).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true 
});

// === EXPLICIT API CONTRACT TYPES ===

export type Store = typeof stores.$inferSelect;
export type InsertStore = z.infer<typeof insertStoreSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type CreateStoreRequest = InsertStore;
export type UpdateStoreRequest = Partial<InsertStore>;

// For the Daraz callback
export type DarazCallbackQuery = {
  code: string;
};

// Helper for importing `varchar` which was missing in the top imports but used in table def
import { varchar } from "drizzle-orm/pg-core";
