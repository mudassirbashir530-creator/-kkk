import { stores, orders, type Store, type InsertStore, type Order, type InsertOrder, type UpdateStoreRequest } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // Stores
  getStores(userId: string): Promise<Store[]>;
  getStore(id: number): Promise<Store | undefined>;
  createStore(store: InsertStore): Promise<Store>;
  updateStore(id: number, store: UpdateStoreRequest): Promise<Store>;
  deleteStore(id: number): Promise<void>;

  // Orders
  getOrders(userId: string): Promise<(Order & { storeName: string | null })[]>;
  upsertOrder(order: InsertOrder): Promise<Order>;
  getStoreOrders(storeId: number): Promise<Order[]>;
}

export class DatabaseStorage implements IStorage {
  async getStores(userId: string): Promise<Store[]> {
    return await db.select().from(stores).where(eq(stores.userId, userId));
  }

  async getStore(id: number): Promise<Store | undefined> {
    const [store] = await db.select().from(stores).where(eq(stores.id, id));
    return store;
  }

  async createStore(store: InsertStore & { userId: string }): Promise<Store> {
    const [newStore] = await db.insert(stores).values(store).returning();
    return newStore;
  }

  async updateStore(id: number, store: UpdateStoreRequest): Promise<Store> {
    const [updated] = await db
      .update(stores)
      .set({ ...store, updatedAt: new Date() })
      .where(eq(stores.id, id))
      .returning();
    return updated;
  }

  async deleteStore(id: number): Promise<void> {
    await db.delete(stores).where(eq(stores.id, id));
  }

  async getOrders(userId: string): Promise<(Order & { storeName: string | null })[]> {
    // Join orders with stores, filter by store.userId
    const rows = await db
      .select({
        order: orders,
        storeName: stores.name,
      })
      .from(orders)
      .innerJoin(stores, eq(orders.storeId, stores.id))
      .where(eq(stores.userId, userId))
      .orderBy(desc(orders.createdAt));

    return rows.map((row) => ({
      ...row.order,
      storeName: row.storeName,
    }));
  }

  async upsertOrder(order: InsertOrder): Promise<Order> {
    // We assume darazOrderId is unique enough within a store context, 
    // but schema doesn't enforce unique constraint on (storeId, darazOrderId) yet.
    // Ideally we should add that constraint, but for now we'll do a check or use conflict if constraint existed.
    // Since we didn't add the constraint in schema.ts, let's check manually first for safety in this lite build.
    
    // Actually, let's use onConflictDoUpdate if we can trust the constraint, 
    // or just find existing first. 
    // Let's rely on finding by darazOrderId AND storeId.
    
    const existing = await db.select()
      .from(orders)
      .where(and(eq(orders.storeId, order.storeId), eq(orders.darazOrderId, order.darazOrderId)))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(orders)
        .set({ ...order, updatedAt: new Date() })
        .where(eq(orders.id, existing[0].id))
        .returning();
      return updated;
    } else {
      const [inserted] = await db.insert(orders).values(order).returning();
      return inserted;
    }
  }

  async getStoreOrders(storeId: number): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.storeId, storeId));
  }
}

export const storage = new DatabaseStorage();
