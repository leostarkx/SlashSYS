import type { Express } from "express";
import { z } from "zod";
import type { IStorage } from "./storage";
import {
  insertProductSchema,
  insertTransactionSchema,
  insertDamagedItemSchema,
  insertBundleSchema,
  insertUserSchema,
  insertWeeklyProfitSchema,
  type Product,
  type BundleItem,
  type SalesStatItem,
} from "@shared/schema";

export function registerRoutes(app: Express, storage: IStorage) {
  // Helper: Get current week string
  function getCurrentWeek(): string {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now.getTime() - start.getTime();
    const oneWeek = 1000 * 60 * 60 * 24 * 7;
    const week = Math.floor(diff / oneWeek) + 1;
    return `أسبوع ${week} - ${now.getFullYear()}`;
  }

  // Auth middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "غير مسجل الدخول" });
    }
    next();
  };

  const requireOwner = (req: any, res: any, next: any) => {
    if (!req.session?.userId || req.session?.userRole !== "صاحب") {
      return res.status(403).json({ error: "غير مصرح" });
    }
    next();
  };

  // ==================== Products ====================
  app.get("/api/products", requireAuth, async (req, res) => {
    const products = await storage.getAllProducts();
    res.json(products);
  });

  app.get("/api/products/:id", requireAuth, async (req, res) => {
    const product = await storage.getProduct(req.params.id);
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json(product);
  });

  app.post("/api/products", requireOwner, async (req, res) => {
    try {
      const data = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(data);
      res.json(product);
    } catch (error) {
      res.status(400).json({ error: "Invalid product data" });
    }
  });

  app.patch("/api/products/:id", requireOwner, async (req, res) => {
    try {
      const data = insertProductSchema.partial().parse(req.body);
      const product = await storage.updateProduct(req.params.id, data);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(400).json({ error: "Invalid product data" });
    }
  });

  app.delete("/api/products/:id", requireOwner, async (req, res) => {
    const success = await storage.deleteProduct(req.params.id);
    if (!success) {
      return res.status(404).json({ error: "Product not found" });
    }
    res.json({ success: true });
  });

  // ==================== Inventory Cost ====================
  app.get("/api/inventory/cost", requireOwner, async (req, res) => {
    const products = await storage.getAllProducts();
    let total = 0;
    const items = products.map((p) => {
      const costPrice = Number(p.costPrice);
      const totalCost = costPrice * p.qty;
      total += totalCost;
      return {
        name: p.name,
        qty: p.qty,
        costPrice,
        totalCost,
      };
    });
    res.json({ total, items });
  });

  // ==================== Transactions ====================
  app.get("/api/transactions", requireAuth, async (req, res) => {
    const transactions = await storage.getAllTransactions();
    res.json(transactions);
  });

  app.get("/api/transactions/:id", requireAuth, async (req, res) => {
    const transaction = await storage.getTransaction(req.params.id);
    if (!transaction) {
      return res.status(404).json({ error: "Transaction not found" });
    }
    res.json(transaction);
  });

  app.delete("/api/transactions/:id", requireOwner, async (req, res) => {
    const success = await storage.deleteTransaction(req.params.id);
    if (!success) {
      return res.status(404).json({ error: "Transaction not found" });
    }
    res.json({ success: true });
  });

  app.delete("/api/transactions", requireOwner, async (req, res) => {
    await storage.deleteAllTransactions();
    res.json({ success: true });
  });

  // ==================== Sales ====================
  const saleItemSchema = z.object({
    productId: z.string(),
    qty: z.number().min(1),
    price: z.number().min(0),
    discount: z.number().min(0).default(0),
    giftProductId: z.string().optional(),
    giftQty: z.number().min(0).default(0),
  });

  app.post("/api/sales", requireOwner, async (req, res) => {
    try {
      const { items } = z
        .object({ items: z.array(saleItemSchema) })
        .parse(req.body);

      const today = new Date().toISOString().slice(0, 10);
      const weekStr = getCurrentWeek();

      for (const item of items) {
        // Get product
        const product = await storage.getProduct(item.productId);
        if (!product || product.qty < item.qty) {
          return res
            .status(400)
            .json({ error: `Insufficient quantity for ${product?.name || "product"}` });
        }

        // Check gift product if provided
        if (item.giftProductId) {
          const giftProduct = await storage.getProduct(item.giftProductId);
          if (!giftProduct || giftProduct.qty < item.giftQty) {
            return res
              .status(400)
              .json({ error: `Insufficient quantity for gift ${giftProduct?.name || "product"}` });
          }
        }

        // Update product quantity
        await storage.updateProduct(item.productId, {
          qty: product.qty - item.qty,
        });

        // Update gift product quantity
        if (item.giftProductId) {
          const giftProduct = await storage.getProduct(item.giftProductId);
          if (giftProduct) {
            await storage.updateProduct(item.giftProductId, {
              qty: giftProduct.qty - item.giftQty,
            });
          }
        }

        // Calculate profit
        const costPrice = Number(product.costPrice);
        const totalPrice = item.price * item.qty - item.discount;
        const profit = totalPrice - costPrice * item.qty;

        // Create transaction
        await storage.createTransaction({
          date: today,
          type: "بيع",
          product: product.name,
          qty: item.qty,
          price: item.price,
          totalPrice,
          profit,
          discount: item.discount,
          gift: item.giftProductId
            ? (await storage.getProduct(item.giftProductId))?.name || ""
            : "",
          giftQty: item.giftQty,
        });

        // Update weekly profit
        const existingWeek = await storage.getWeeklyProfit(weekStr);
        if (existingWeek) {
          const currentProfit = Number(existingWeek.profit);
          await storage.updateWeeklyProfit(existingWeek.id, currentProfit + profit);
        } else {
          await storage.createWeeklyProfit({
            week: weekStr,
            profit,
          });
        }
      }

      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: "Invalid sale data" });
    }
  });

  // ==================== Return Transaction ====================
  app.post("/api/transactions/:id/return", requireAuth, async (req, res) => {
    try {
      const { returnQty, damagedQty } = z
        .object({
          returnQty: z.number().min(1),
          damagedQty: z.number().min(0).default(0),
        })
        .parse(req.body);

      const transaction = await storage.getTransaction(req.params.id);
      if (!transaction) {
        return res.status(404).json({ error: "Transaction not found" });
      }

      if (returnQty > transaction.qty || damagedQty > returnQty) {
        return res.status(400).json({ error: "Invalid quantities" });
      }

      // Find product by name
      const products = await storage.getAllProducts();
      const product = products.find((p) => p.name === transaction.product);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      // Update product quantity (only non-damaged items)
      const returnToStock = returnQty - damagedQty;
      await storage.updateProduct(product.id, {
        qty: product.qty + returnToStock,
      });

      // Add damaged items if any
      if (damagedQty > 0) {
        const today = new Date().toISOString().slice(0, 10);
        await storage.createDamagedItem({
          name: product.name,
          qty: damagedQty,
          date: today,
        });
      }

      // Calculate refunded profit (negative) - use actual profit from transaction to account for discounts
      const unitProfit = Number(transaction.profit) / transaction.qty;
      const refundedProfit = -unitProfit * returnQty;
      
      // Calculate refunded total price (prorate discount)
      const unitTotalPrice = Number(transaction.totalPrice) / transaction.qty;
      const refundedTotalPrice = -unitTotalPrice * returnQty;

      // Create return transaction
      const today = new Date().toISOString().slice(0, 10);
      await storage.createTransaction({
        date: today,
        type: "استرجاع",
        product: product.name,
        qty: returnQty,
        price: Number(transaction.price),
        totalPrice: refundedTotalPrice,
        profit: refundedProfit,
        discount: 0,
        gift: "",
        giftQty: 0,
      });

      // Update weekly profit
      const weekStr = getCurrentWeek();
      const existingWeek = await storage.getWeeklyProfit(weekStr);
      if (existingWeek) {
        const currentProfit = Number(existingWeek.profit);
        await storage.updateWeeklyProfit(existingWeek.id, currentProfit + refundedProfit);
      } else {
        await storage.createWeeklyProfit({
          week: weekStr,
          profit: refundedProfit,
        });
      }

      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: "Invalid return data" });
    }
  });

  // ==================== Weekly Profit ====================
  app.get("/api/weekly-profit", requireOwner, async (req, res) => {
    const profit = await storage.getAllWeeklyProfit();
    res.json(profit);
  });

  app.delete("/api/weekly-profit/:id", requireOwner, async (req, res) => {
    const success = await storage.deleteWeeklyProfit(req.params.id);
    if (!success) {
      return res.status(404).json({ error: "Weekly profit not found" });
    }
    res.json({ success: true });
  });

  app.delete("/api/weekly-profit", requireOwner, async (req, res) => {
    await storage.deleteAllWeeklyProfit();
    res.json({ success: true });
  });

  // ==================== Damaged Items ====================
  app.get("/api/damaged", requireAuth, async (req, res) => {
    const items = await storage.getAllDamagedItems();
    res.json(items);
  });

  app.post("/api/damaged", requireAuth, async (req, res) => {
    try {
      const { productId, qty } = z
        .object({
          productId: z.string(),
          qty: z.number().min(1),
        })
        .parse(req.body);

      const product = await storage.getProduct(productId);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }

      if (product.qty < qty) {
        return res.status(400).json({ error: "Insufficient quantity" });
      }

      // Update product quantity
      await storage.updateProduct(productId, {
        qty: product.qty - qty,
      });

      // Create damaged item record
      const today = new Date().toISOString().slice(0, 10);
      const item = await storage.createDamagedItem({
        name: product.name,
        qty,
        date: today,
      });

      res.json(item);
    } catch (error) {
      res.status(400).json({ error: "Invalid damaged item data" });
    }
  });

  app.delete("/api/damaged/:id", requireOwner, async (req, res) => {
    const success = await storage.deleteDamagedItem(req.params.id);
    if (!success) {
      return res.status(404).json({ error: "Damaged item not found" });
    }
    res.json({ success: true });
  });

  // ==================== Bundles ====================
  app.get("/api/bundles", requireAuth, async (req, res) => {
    const bundles = await storage.getAllBundles();
    res.json(bundles);
  });

  app.post("/api/bundles", requireAuth, async (req, res) => {
    try {
      const data = insertBundleSchema.parse(req.body);
      const bundle = await storage.createBundle(data);
      res.json(bundle);
    } catch (error) {
      res.status(400).json({ error: "Invalid bundle data" });
    }
  });

  app.delete("/api/bundles/:id", requireOwner, async (req, res) => {
    const success = await storage.deleteBundle(req.params.id);
    if (!success) {
      return res.status(404).json({ error: "Bundle not found" });
    }
    res.json({ success: true });
  });

  app.post("/api/bundles/:id/sell", requireAuth, async (req, res) => {
    try {
      const bundle = await storage.getBundle(req.params.id);
      if (!bundle) {
        return res.status(404).json({ error: "Bundle not found" });
      }

      const items: BundleItem[] = JSON.parse(bundle.items);

      // Check if all items are available
      for (const item of items) {
        const product = await storage.getProduct(item.productId);
        if (!product || product.qty < item.qty) {
          return res
            .status(400)
            .json({ error: `Insufficient quantity for ${product?.name || "product"}` });
        }
      }

      // Deduct quantities and calculate cost
      let totalCost = 0;
      for (const item of items) {
        const product = await storage.getProduct(item.productId);
        if (product) {
          await storage.updateProduct(item.productId, {
            qty: product.qty - item.qty,
          });
          totalCost += Number(product.costPrice) * item.qty;
        }
      }

      // Calculate profit
      const bundlePrice = Number(bundle.bundlePrice);
      const profit = bundlePrice - totalCost;

      // Create transaction
      const today = new Date().toISOString().slice(0, 10);
      await storage.createTransaction({
        date: today,
        type: "بيع",
        product: `بكج: ${bundle.name}`,
        qty: 1,
        price: bundlePrice,
        totalPrice: bundlePrice,
        profit,
        discount: 0,
        gift: "",
        giftQty: 0,
      });

      // Update weekly profit
      const weekStr = getCurrentWeek();
      const existingWeek = await storage.getWeeklyProfit(weekStr);
      if (existingWeek) {
        const currentProfit = Number(existingWeek.profit);
        await storage.updateWeeklyProfit(existingWeek.id, currentProfit + profit);
      } else {
        await storage.createWeeklyProfit({
          week: weekStr,
          profit,
        });
      }

      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: "Failed to sell bundle" });
    }
  });

  app.post("/api/bundles/:id/return", requireAuth, async (req, res) => {
    try {
      const bundle = await storage.getBundle(req.params.id);
      if (!bundle) {
        return res.status(404).json({ error: "Bundle not found" });
      }

      const items: BundleItem[] = JSON.parse(bundle.items);

      // Return quantities and calculate cost
      let totalCost = 0;
      for (const item of items) {
        const product = await storage.getProduct(item.productId);
        if (product) {
          await storage.updateProduct(item.productId, {
            qty: product.qty + item.qty,
          });
          totalCost += Number(product.costPrice) * item.qty;
        }
      }

      // Calculate negative profit
      const bundlePrice = Number(bundle.bundlePrice);
      const profit = -(bundlePrice - totalCost);

      // Create return transaction
      const today = new Date().toISOString().slice(0, 10);
      await storage.createTransaction({
        date: today,
        type: "استرجاع بكج",
        product: `بكج: ${bundle.name}`,
        qty: 1,
        price: -bundlePrice,
        totalPrice: -bundlePrice,
        profit,
        discount: 0,
        gift: "",
        giftQty: 0,
      });

      // Update weekly profit
      const weekStr = getCurrentWeek();
      const existingWeek = await storage.getWeeklyProfit(weekStr);
      if (existingWeek) {
        const currentProfit = Number(existingWeek.profit);
        await storage.updateWeeklyProfit(existingWeek.id, currentProfit + profit);
      } else {
        await storage.createWeeklyProfit({
          week: weekStr,
          profit,
        });
      }

      res.json({ success: true });
    } catch (error) {
      res.status(400).json({ error: "Failed to return bundle" });
    }
  });

  // ==================== Sales Statistics ====================
  app.get("/api/sales-stats", requireOwner, async (req, res) => {
    const { month, day } = req.query;

    const transactions = await storage.getAllTransactions();
    const salesMap = new Map<string, number>();

    transactions.forEach((t) => {
      if (t.type !== "بيع") return;

      // Filter by date
      if (month && !t.date.startsWith(month as string)) return;
      if (day && t.date !== day) return;

      const current = salesMap.get(t.product) || 0;
      salesMap.set(t.product, current + t.qty);
    });

    // Convert to array and sort
    const stats: SalesStatItem[] = Array.from(salesMap.entries())
      .map(([name, qty]) => ({ name, qty, rank: 0 }))
      .sort((a, b) => b.qty - a.qty)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    res.json(stats);
  });

  // ==================== Users & Auth ====================
  app.post("/api/register", requireOwner, async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      
      const existingUser = await storage.getUserByUsername(data.username);
      if (existingUser) {
        return res.status(400).json({ error: "اسم المستخدم موجود مسبقاً" });
      }

      const user = await storage.createUser(data);
      
      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (error) {
      res.status(400).json({ error: "بيانات غير صحيحة" });
    }
  });

  app.post("/api/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "اسم المستخدم وكلمة المرور مطلوبة" });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user || user.password !== password) {
        return res.status(401).json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" });
      }

      if (req.session) {
        req.session.userId = user.id;
        req.session.userRole = user.role;
      }

      res.json({ id: user.id, username: user.username, role: user.role });
    } catch (error) {
      res.status(500).json({ error: "حدث خطأ أثناء تسجيل الدخول" });
    }
  });

  app.post("/api/logout", (req, res) => {
    req.session?.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get("/api/me", requireAuth, async (req, res) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: "غير مسجل الدخول" });
    }

    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(404).json({ error: "المستخدم غير موجود" });
    }

    res.json({ id: user.id, username: user.username, role: user.role });
  });

  // ==================== Profit Reports ====================
  app.get("/api/profit/daily", requireOwner, async (req, res) => {
    const { date } = req.query;
    const targetDate = (date as string) || new Date().toISOString().slice(0, 10);

    const transactions = await storage.getAllTransactions();
    const dailyProfit = transactions
      .filter((t) => t.date === targetDate)
      .reduce((sum, t) => sum + Number(t.profit), 0);

    res.json({ date: targetDate, profit: dailyProfit });
  });

  app.get("/api/profit/monthly", requireOwner, async (req, res) => {
    const { month } = req.query;
    const now = new Date();
    const targetMonth = (month as string) || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const transactions = await storage.getAllTransactions();
    const monthlyProfit = transactions
      .filter((t) => t.date.startsWith(targetMonth))
      .reduce((sum, t) => sum + Number(t.profit), 0);

    res.json({ month: targetMonth, profit: monthlyProfit });
  });

  app.get("/api/profit/range", requireOwner, async (req, res) => {
    const { start, end } = req.query;
    
    if (!start || !end) {
      return res.status(400).json({ error: "تاريخ البداية والنهاية مطلوبان" });
    }

    const transactions = await storage.getAllTransactions();
    const rangeProfit = transactions
      .filter((t) => t.date >= (start as string) && t.date <= (end as string))
      .reduce((sum, t) => sum + Number(t.profit), 0);

    res.json({ start, end, profit: rangeProfit });
  });

  // ==================== Export/Import ====================
  app.get("/api/export", requireOwner, async (req, res) => {
    try {
      const products = await storage.getAllProducts();
      const transactions = await storage.getAllTransactions();
      const weeklyProfit = await storage.getAllWeeklyProfit();
      const damagedItems = await storage.getAllDamagedItems();
      const bundles = await storage.getAllBundles();

      const exportData = {
        version: "1.0",
        exportDate: new Date().toISOString(),
        products,
        transactions,
        weeklyProfit,
        damagedItems,
        bundles,
      };

      res.setHeader("Content-Type", "application/json");
      res.setHeader("Content-Disposition", `attachment; filename=slash-backup-${Date.now()}.json`);
      res.json(exportData);
    } catch (error) {
      res.status(500).json({ error: "فشل التصدير" });
    }
  });

  app.post("/api/import", requireOwner, async (req, res) => {
    try {
      const data = req.body;

      if (!data || typeof data !== "object") {
        return res.status(400).json({ error: "بيانات غير صالحة" });
      }

      if (!Array.isArray(data.products)) {
        return res.status(400).json({ error: "بيانات المنتجات غير صالحة" });
      }

      if (!Array.isArray(data.transactions)) {
        return res.status(400).json({ error: "بيانات المعاملات غير صالحة" });
      }

      if (!Array.isArray(data.weeklyProfit)) {
        return res.status(400).json({ error: "بيانات الأرباح الأسبوعية غير صالحة" });
      }

      if (!Array.isArray(data.damagedItems)) {
        return res.status(400).json({ error: "بيانات القطع التالفة غير صالحة" });
      }

      if (!Array.isArray(data.bundles)) {
        return res.status(400).json({ error: "بيانات البكجات غير صالحة" });
      }

      const productsToImport: any[] = [];
      for (const product of data.products) {
        try {
          const validated = insertProductSchema.parse({
            name: product.name,
            qty: product.qty,
            costPrice: Number(product.costPrice),
            salePrice: Number(product.salePrice),
            img: product.img,
            status: product.status,
            minAlert: product.minAlert,
            expectedArrival: product.expectedArrival,
          });
          productsToImport.push(validated);
        } catch (validationError) {
          return res.status(400).json({ 
            error: `خطأ في التحقق من بيانات المنتج: ${product.name || "غير معروف"}` 
          });
        }
      }

      const transactionsToImport: any[] = [];
      for (const transaction of data.transactions) {
        try {
          const validated = insertTransactionSchema.parse({
            date: transaction.date,
            type: transaction.type,
            product: transaction.product,
            qty: transaction.qty,
            price: Number(transaction.price),
            totalPrice: Number(transaction.totalPrice),
            profit: Number(transaction.profit),
            discount: Number(transaction.discount || 0),
            gift: transaction.gift,
            giftQty: transaction.giftQty,
          });
          transactionsToImport.push(validated);
        } catch (validationError) {
          return res.status(400).json({ 
            error: `خطأ في التحقق من بيانات المعاملة` 
          });
        }
      }

      const weeklyProfitToImport: any[] = [];
      for (const profit of data.weeklyProfit) {
        try {
          const validated = insertWeeklyProfitSchema.parse({
            week: profit.week,
            profit: Number(profit.profit),
          });
          weeklyProfitToImport.push(validated);
        } catch (validationError) {
          return res.status(400).json({ 
            error: `خطأ في التحقق من بيانات الأرباح الأسبوعية` 
          });
        }
      }

      const damagedItemsToImport: any[] = [];
      for (const item of data.damagedItems) {
        try {
          const validated = insertDamagedItemSchema.parse({
            name: item.name,
            qty: item.qty,
            date: item.date,
          });
          damagedItemsToImport.push(validated);
        } catch (validationError) {
          return res.status(400).json({ 
            error: `خطأ في التحقق من بيانات القطع التالفة` 
          });
        }
      }

      const bundlesToImport: any[] = [];
      for (const bundle of data.bundles) {
        try {
          const validated = insertBundleSchema.parse({
            name: bundle.name,
            items: bundle.items,
            bundlePrice: Number(bundle.bundlePrice),
          });
          bundlesToImport.push(validated);
        } catch (validationError) {
          return res.status(400).json({ 
            error: `خطأ في التحقق من بيانات البكجات` 
          });
        }
      }

      await storage.deleteAllTransactions();
      await storage.deleteAllWeeklyProfit();

      const allProducts = await storage.getAllProducts();
      for (const product of allProducts) {
        await storage.deleteProduct(product.id);
      }

      const allDamagedItems = await storage.getAllDamagedItems();
      for (const item of allDamagedItems) {
        await storage.deleteDamagedItem(item.id);
      }

      const allBundles = await storage.getAllBundles();
      for (const bundle of allBundles) {
        await storage.deleteBundle(bundle.id);
      }

      for (const product of productsToImport) {
        await storage.createProduct(product);
      }

      for (const transaction of transactionsToImport) {
        await storage.createTransaction(transaction);
      }

      for (const profit of weeklyProfitToImport) {
        await storage.createWeeklyProfit(profit);
      }

      for (const item of damagedItemsToImport) {
        await storage.createDamagedItem(item);
      }

      for (const bundle of bundlesToImport) {
        await storage.createBundle(bundle);
      }

      res.json({ success: true, message: "تم استيراد البيانات بنجاح" });
    } catch (error) {
      console.error("Import error:", error);
      res.status(500).json({ error: "فشل الاستيراد" });
    }
  });
}
