import type {
  Product,
  InsertProduct,
  Transaction,
  InsertTransaction,
  WeeklyProfit,
  InsertWeeklyProfit,
  DamagedItem,
  InsertDamagedItem,
  Bundle,
  InsertBundle,
  SalesStatItem,
  User,
  InsertUser,
} from "@shared/schema";
import { products, transactions, weeklyProfit, damagedItems, bundles, users } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Products
  getAllProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(data: InsertProduct): Promise<Product>;
  updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;

  // Transactions
  getAllTransactions(): Promise<Transaction[]>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  createTransaction(data: InsertTransaction): Promise<Transaction>;
  deleteTransaction(id: string): Promise<boolean>;
  deleteAllTransactions(): Promise<void>;

  // Weekly Profit
  getAllWeeklyProfit(): Promise<WeeklyProfit[]>;
  getWeeklyProfit(week: string): Promise<WeeklyProfit | undefined>;
  createWeeklyProfit(data: InsertWeeklyProfit): Promise<WeeklyProfit>;
  updateWeeklyProfit(id: string, profit: number): Promise<void>;
  deleteWeeklyProfit(id: string): Promise<boolean>;
  deleteAllWeeklyProfit(): Promise<void>;

  // Damaged Items
  getAllDamagedItems(): Promise<DamagedItem[]>;
  createDamagedItem(data: InsertDamagedItem): Promise<DamagedItem>;
  deleteDamagedItem(id: string): Promise<boolean>;

  // Bundles
  getAllBundles(): Promise<Bundle[]>;
  getBundle(id: string): Promise<Bundle | undefined>;
  createBundle(data: InsertBundle): Promise<Bundle>;
  deleteBundle(id: string): Promise<boolean>;

  // Users
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(data: InsertUser): Promise<User>;
  deleteUser(id: string): Promise<boolean>;
}

// Database storage implementation
export class DatabaseStorage implements IStorage {
  private initialized = false;

  private async ensureDefaultUsers() {
    if (this.initialized) return;
    
    // Check if default users exist (query directly to avoid recursion)
    const [existingOwner] = await db.select().from(users).where(eq(users.username, "Leo"));
    if (!existingOwner) {
      await db.insert(users).values({
        username: "Leo",
        password: "Leo2025",
        role: "صاحب",
      });
    }

    const [existingWorker] = await db.select().from(users).where(eq(users.username, "zainab"));
    if (!existingWorker) {
      await db.insert(users).values({
        username: "zainab",
        password: "zainab123",
        role: "عامل",
      });
    }

    this.initialized = true;
  }

  // Products
  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async createProduct(data: InsertProduct): Promise<Product> {
    const [product] = await db
      .insert(products)
      .values({
        name: data.name,
        qty: data.qty,
        costPrice: String(data.costPrice),
        salePrice: String(data.salePrice),
        img: data.img || "https://via.placeholder.com/200",
        status: data.status || "بالمخزن",
        minAlert: data.minAlert,
        expectedArrival: data.expectedArrival,
      })
      .returning();
    return product;
  }

  async updateProduct(
    id: string,
    data: Partial<InsertProduct>
  ): Promise<Product | undefined> {
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.qty !== undefined) updateData.qty = data.qty;
    if (data.costPrice !== undefined) updateData.costPrice = String(data.costPrice);
    if (data.salePrice !== undefined) updateData.salePrice = String(data.salePrice);
    if (data.img !== undefined) updateData.img = data.img;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.minAlert !== undefined) updateData.minAlert = data.minAlert;
    if (data.expectedArrival !== undefined) updateData.expectedArrival = data.expectedArrival;

    const [product] = await db
      .update(products)
      .set(updateData)
      .where(eq(products.id, id))
      .returning();
    return product || undefined;
  }

  async deleteProduct(id: string): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Transactions
  async getAllTransactions(): Promise<Transaction[]> {
    return await db.select().from(transactions);
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
    return transaction || undefined;
  }

  async createTransaction(data: InsertTransaction): Promise<Transaction> {
    const today = new Date().toISOString().slice(0, 10);
    const [transaction] = await db
      .insert(transactions)
      .values({
        date: data.date || today,
        type: data.type || "بيع",
        product: data.product,
        qty: data.qty,
        price: String(data.price),
        totalPrice: String(data.totalPrice),
        profit: String(data.profit),
        discount: String(data.discount || 0),
        gift: data.gift || "",
        giftQty: data.giftQty || 0,
      })
      .returning();
    return transaction;
  }

  async deleteTransaction(id: string): Promise<boolean> {
    const result = await db.delete(transactions).where(eq(transactions.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async deleteAllTransactions(): Promise<void> {
    await db.delete(transactions);
  }

  // Weekly Profit
  async getAllWeeklyProfit(): Promise<WeeklyProfit[]> {
    return await db.select().from(weeklyProfit);
  }

  async getWeeklyProfit(week: string): Promise<WeeklyProfit | undefined> {
    const [profit] = await db.select().from(weeklyProfit).where(eq(weeklyProfit.week, week));
    return profit || undefined;
  }

  async createWeeklyProfit(data: InsertWeeklyProfit): Promise<WeeklyProfit> {
    const [profit] = await db
      .insert(weeklyProfit)
      .values({
        week: data.week,
        profit: String(data.profit),
      })
      .returning();
    return profit;
  }

  async updateWeeklyProfit(id: string, profitAmount: number): Promise<void> {
    await db
      .update(weeklyProfit)
      .set({ profit: String(profitAmount) })
      .where(eq(weeklyProfit.id, id));
  }

  async deleteWeeklyProfit(id: string): Promise<boolean> {
    const result = await db.delete(weeklyProfit).where(eq(weeklyProfit.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async deleteAllWeeklyProfit(): Promise<void> {
    await db.delete(weeklyProfit);
  }

  // Damaged Items
  async getAllDamagedItems(): Promise<DamagedItem[]> {
    return await db.select().from(damagedItems);
  }

  async createDamagedItem(data: InsertDamagedItem): Promise<DamagedItem> {
    const [item] = await db
      .insert(damagedItems)
      .values({
        name: data.name,
        qty: data.qty,
        date: data.date,
      })
      .returning();
    return item;
  }

  async deleteDamagedItem(id: string): Promise<boolean> {
    const result = await db.delete(damagedItems).where(eq(damagedItems.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Bundles
  async getAllBundles(): Promise<Bundle[]> {
    return await db.select().from(bundles);
  }

  async getBundle(id: string): Promise<Bundle | undefined> {
    const [bundle] = await db.select().from(bundles).where(eq(bundles.id, id));
    return bundle || undefined;
  }

  async createBundle(data: InsertBundle): Promise<Bundle> {
    const [bundle] = await db
      .insert(bundles)
      .values({
        name: data.name,
        items: data.items,
        bundlePrice: String(data.bundlePrice),
      })
      .returning();
    return bundle;
  }

  async deleteBundle(id: string): Promise<boolean> {
    const result = await db.delete(bundles).where(eq(bundles.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  // Users
  async getAllUsers(): Promise<User[]> {
    await this.ensureDefaultUsers();
    return await db.select().from(users);
  }

  async getUser(id: string): Promise<User | undefined> {
    await this.ensureDefaultUsers();
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    await this.ensureDefaultUsers();
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(data: InsertUser): Promise<User> {
    await this.ensureDefaultUsers();
    const [user] = await db
      .insert(users)
      .values({
        username: data.username,
        password: data.password,
        role: data.role || "عامل",
      })
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await db.delete(users).where(eq(users.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
}
