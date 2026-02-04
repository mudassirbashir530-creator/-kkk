import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

export function useOrders(filters?: { storeId?: string, status?: string, search?: string }) {
  // Construct query key based on filters to ensure proper caching
  const queryKey = [api.orders.list.path, filters];
  
  return useQuery({
    queryKey,
    queryFn: async () => {
      // Build query string manually or via URLSearchParams
      const params = new URLSearchParams();
      if (filters?.storeId) params.append("storeId", filters.storeId);
      if (filters?.status && filters.status !== "all") params.append("status", filters.status);
      if (filters?.search) params.append("search", filters.search);
      
      const url = `${api.orders.list.path}?${params.toString()}`;
      const res = await fetch(url, { credentials: "include" });
      
      if (!res.ok) throw new Error("Failed to fetch orders");
      return api.orders.list.responses[200].parse(await res.json());
    },
  });
}

export function useSyncOrders() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.orders.sync.path, {
        method: api.orders.sync.method,
        credentials: "include",
      });
      
      if (!res.ok) throw new Error("Sync failed");
      return api.orders.sync.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
      toast({
        title: "Sync Complete",
        description: `${data.message}`,
      });
    },
    onError: () => {
      toast({
        title: "Sync Failed",
        description: "Could not sync orders. Please check your store connection.",
        variant: "destructive",
      });
    },
  });
}

export function useGenerateLabels() {
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (orderIds: number[]) => {
      const res = await fetch(api.labels.generate.path, {
        method: api.labels.generate.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds }),
        credentials: "include",
      });

      if (!res.ok) throw new Error("Label generation failed");
      return api.labels.generate.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      // Open PDF in new tab
      window.open(data.url, "_blank");
      toast({
        title: "Labels Generated",
        description: "Your shipping labels are ready.",
      });
    },
    onError: () => {
      toast({
        title: "Generation Failed",
        description: "Could not generate labels. Try again later.",
        variant: "destructive",
      });
    },
  });
}
