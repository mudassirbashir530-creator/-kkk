import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { api } from "@shared/routes";
import { darazRequest } from "./daraz";
import { z } from "zod";
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const DARAZ_APP_KEY = process.env.DARAZ_APP_KEY || "503076"; // Example/Default
const DARAZ_APP_SECRET = process.env.DARAZ_APP_SECRET || "dummy_secret_replace_me";
const DARAZ_REDIRECT_URI = `https://${process.env.REPL_SLUG}.${process.env.REPL_OWNER}.repl.co/api/callback`; // We need to handle this dynamically or ask user

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // 1. Setup Auth
  await setupAuth(app);
  registerAuthRoutes(app);

  // 2. Store Routes
  
  // List Stores
  app.get(api.stores.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const stores = await storage.getStores(userId);
    res.json(stores);
  });

  // Get Auth URL for Daraz
  app.get(api.stores.getAuthUrl.path, isAuthenticated, (req, res) => {
    // Construct the OAuth URL
    // https://api.daraz.pk/oauth/authorize?response_type=code&force_auth=true&redirect_uri=${redirect_uri}&client_id=${app_key}
    
    // Construct dynamic redirect URI based on current request host
    const redirectUri = `https://${req.headers.host}/api/stores/callback`;
    
    const url = `https://api.daraz.pk/oauth/authorize?response_type=code&force_auth=true&redirect_uri=${encodeURIComponent(redirectUri)}&client_id=${DARAZ_APP_KEY}`;
    res.json({ url });
  });

  // Callback / Exchange Code
  // This handles the redirect from Daraz
  app.get('/api/stores/callback', isAuthenticated, async (req: any, res) => {
    const code = req.query.code as string;
    const userId = req.user.claims.sub;

    if (!code) {
      return res.redirect('/stores?error=Missing code');
    }

    try {
      // Exchange code for token using the robust signing logic in darazRequest
      const response = await darazRequest("/auth/token/create", { code }, DARAZ_APP_KEY, DARAZ_APP_SECRET);
      
      // The response typically contains:
      // { access_token, refresh_token, expires_in, refresh_expires_in, country, account, account_id, ... }
      
      const storeData = {
        userId,
        name: response.account || response.account_platform || "Daraz Store",
        sellerId: response.country_user_info?.[0]?.seller_id || response.account_id || "unknown",
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        accessTokenExpiresAt: new Date(Date.now() + (response.expires_in * 1000)),
        refreshTokenExpiresAt: new Date(Date.now() + (response.refresh_expires_in ? response.refresh_expires_in * 1000 : 30 * 24 * 60 * 60 * 1000)),
        region: response.country || "pk",
      };

      await storage.createStore(storeData);
      // Redirect to dashboard with success flag
      res.redirect('/dashboard?store_connected=true');
    } catch (error: any) {
      console.error("Daraz Auth Error:", error);
      res.redirect(`/stores?error=${encodeURIComponent(error.message)}`);
    }
  });

  // Keep the POST endpoint just in case manual exchange is needed, but the GET callback is primary for OAuth redirect flow
  app.post(api.stores.exchangeCode.path, isAuthenticated, async (req: any, res) => {
    const { code } = req.body;
    const userId = req.user.claims.sub;

    try {
      // Exchange code for token
      const response = await darazRequest("/auth/token/create", { code }, DARAZ_APP_KEY, DARAZ_APP_SECRET);
      
      // Response format: { access_token, refresh_token, expires_in, account: "name", ... }
      // Daraz response might vary, usually:
      // { access_token: "...", refresh_token: "...", country: "pk", account: "seller_name", ... }
      
      const storeData = {
        userId,
        name: response.account || response.account_platform || "Daraz Store",
        sellerId: response.country_user_info?.[0]?.seller_id || "unknown",
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        accessTokenExpiresAt: new Date(Date.now() + (response.expires_in * 1000)),
        refreshTokenExpiresAt: new Date(Date.now() + (30 * 24 * 60 * 60 * 1000)), // Approx 30 days usually
        region: response.country || "pk",
        params: response,
      };

      const newStore = await storage.createStore(storeData);
      res.status(201).json(newStore);
    } catch (error: any) {
      console.error("Daraz Auth Error:", error);
      res.status(400).json({ message: "Failed to authenticate with Daraz: " + error.message });
    }
  });

  app.delete(api.stores.delete.path, isAuthenticated, async (req: any, res) => {
    // Check ownership? 
    // In real app, verify store belongs to user.
    await storage.deleteStore(Number(req.params.id));
    res.status(204).send();
  });

  // 3. Order Routes

  // List Orders
  app.get(api.orders.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const orders = await storage.getOrders(userId);
    res.json(orders);
  });

  // Sync Orders
  app.post(api.orders.sync.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const stores = await storage.getStores(userId);
    
    let totalSynced = 0;

    for (const store of stores) {
      try {
        // Fetch orders from Daraz
        // API: /orders/get
        // Params: created_after, update_after, etc. 
        // For sync all, maybe just get recent? Or allow params.
        // Let's default to last 30 days for this demo.
        const createdAfter = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        
        const response = await darazRequest(
          "/orders/get", 
          { created_after: createdAfter, sort_direction: "DESC", limit: 50 }, 
          DARAZ_APP_KEY, 
          DARAZ_APP_SECRET, 
          store.accessToken
        );

        if (response.data && response.data.orders) {
          for (const dOrder of response.data.orders) {
             await storage.upsertOrder({
               storeId: store.id,
               darazOrderId: dOrder.order_id,
               orderNumber: dOrder.order_number,
               price: dOrder.price,
               paymentMethod: dOrder.payment_method,
               status: dOrder.statuses?.[0] || dOrder.status || "pending",
               itemsCount: parseInt(dOrder.items_count) || 0,
               items: dOrder.items || [], // Items might need separate fetch (/order/items/get) but sometimes included
               shippingInfo: {
                 firstName: dOrder.address_billing?.first_name,
                 lastName: dOrder.address_billing?.last_name,
                 phone: dOrder.address_billing?.phone,
                 address: dOrder.address_billing?.address1,
                 city: dOrder.address_billing?.city,
               },
               syncedAt: new Date(),
             });
             totalSynced++;
          }
        }
      } catch (err) {
        console.error(`Failed to sync store ${store.name}:`, err);
        // Continue to next store
      }
    }

    res.json({ synced: totalSynced, message: `Synced ${totalSynced} orders from ${stores.length} stores` });
  });

  // 4. Bulk Labels
  app.post(api.labels.generate.path, isAuthenticated, async (req, res) => {
    const { orderIds } = req.body;
    
    // In a real app, we would fetch label data/PDF/HTML from Daraz API for each order
    // API: /order/document/get (or similar)
    // For this demo, we will generate a dummy PDF combining "labels".

    try {
      const pdfDoc = await PDFDocument.create();
      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

      for (const id of orderIds) {
        // Here we would normally fetch the label PDF from Daraz and merge it
        // const labelPdfBytes = await fetchLabelFromDaraz(id);
        // const labelPdf = await PDFDocument.load(labelPdfBytes);
        // ... merge pages ...

        // Mock label generation
        const page = pdfDoc.addPage([400, 600]);
        const { width, height } = page.getSize();
        page.drawText(`Shipping Label for Order #${id}`, {
          x: 50,
          y: height - 50,
          size: 20,
          font: helveticaFont,
          color: rgb(0, 0, 0),
        });
        page.drawText(`Store: My Store`, { x: 50, y: height - 80, size: 15 });
        page.drawText(`Tracking: PK-DEX-${Math.random().toString().slice(2, 10)}`, { x: 50, y: height - 110, size: 15 });
      }

      const pdfBytes = await pdfDoc.save();
      
      // We could upload this to storage and return URL, or return base64.
      // For simplicity, let's return a data URL or serve it directly?
      // The API contract says return URL. 
      // Let's create a temporary route or just return base64 data URI for immediate download.
      const base64Pdf = Buffer.from(pdfBytes).toString('base64');
      const dataUrl = `data:application/pdf;base64,${base64Pdf}`;
      
      res.json({ 
        url: dataUrl, 
        filename: `bulk-labels-${Date.now()}.pdf` 
      });

    } catch (error: any) {
      console.error("Label generation error:", error);
      res.status(500).json({ message: "Failed to generate labels" });
    }
  });

  return httpServer;
}
