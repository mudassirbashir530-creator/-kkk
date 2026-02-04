import { z } from 'zod';
import { insertStoreSchema, stores, orders } from './schema';

// ============================================
// SHARED ERROR SCHEMAS
// ============================================
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// ============================================
// API CONTRACT
// ============================================
export const api = {
  stores: {
    list: {
      method: 'GET' as const,
      path: '/api/stores',
      responses: {
        200: z.array(z.custom<typeof stores.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/stores',
      // We don't create stores manually with a full body usually, 
      // but for testing or manual add if needed:
      input: insertStoreSchema,
      responses: {
        201: z.custom<typeof stores.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/stores/:id',
      responses: {
        204: z.void(),
        404: errorSchemas.notFound,
      },
    },
    // The auth URL generation endpoint
    getAuthUrl: {
      method: 'GET' as const,
      path: '/api/stores/auth-url',
      responses: {
        200: z.object({ url: z.string() }),
      },
    },
    // The callback handler will be a browser redirect mostly, but if we did it via API:
    exchangeCode: {
      method: 'POST' as const,
      path: '/api/stores/exchange',
      input: z.object({ code: z.string() }),
      responses: {
        201: z.custom<typeof stores.$inferSelect>(),
        400: errorSchemas.validation,
      },
    }
  },
  orders: {
    list: {
      method: 'GET' as const,
      path: '/api/orders',
      input: z.object({
        storeId: z.coerce.number().optional(),
        status: z.string().optional(),
        search: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof orders.$inferSelect & { storeName?: string }>()),
      },
    },
    sync: {
      method: 'POST' as const,
      path: '/api/orders/sync',
      // Empty body implies sync all
      responses: {
        200: z.object({ 
          synced: z.number(), 
          message: z.string() 
        }),
      },
    },
  },
  labels: {
    generate: {
      method: 'POST' as const,
      path: '/api/labels/generate',
      input: z.object({
        orderIds: z.array(z.number()),
      }),
      responses: {
        200: z.object({
          url: z.string(), // URL to download the PDF
          filename: z.string(),
        }),
      },
    }
  }
};

// ============================================
// HELPER FUNCTIONS
// ============================================
export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}

// ============================================
// TYPE HELPERS
// ============================================
export type StoreInput = z.infer<typeof api.stores.create.input>;
export type StoreResponse = z.infer<typeof api.stores.create.responses[201]>;
export type OrderListResponse = z.infer<typeof api.orders.list.responses[200]>;
