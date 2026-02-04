import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type StoreResponse } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useStores() {
  return useQuery({
    queryKey: [api.stores.list.path],
    queryFn: async () => {
      const res = await fetch(api.stores.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch stores");
      return api.stores.list.responses[200].parse(await res.json());
    },
  });
}

export function useDeleteStore() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.stores.delete.path, { id });
      const res = await fetch(url, { 
        method: api.stores.delete.method,
        credentials: "include" 
      });
      
      if (!res.ok) {
        if (res.status === 404) throw new Error("Store not found");
        throw new Error("Failed to delete store");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.stores.list.path] });
      // Also invalidate orders as they might be related
      queryClient.invalidateQueries({ queryKey: [api.orders.list.path] });
      toast({
        title: "Store disconnected",
        description: "The store has been successfully removed.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useStoreAuth() {
  const { toast } = useToast();

  const getAuthUrl = useMutation({
    mutationFn: async () => {
      const res = await fetch(api.stores.getAuthUrl.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to get auth URL");
      return api.stores.getAuthUrl.responses[200].parse(await res.json());
    },
    onSuccess: (data) => {
      // Redirect user to Daraz OAuth
      window.location.href = data.url;
    },
    onError: (error: Error) => {
      toast({
        title: "Connection Failed",
        description: "Could not initialize Daraz connection. Please try again.",
        variant: "destructive",
      });
    }
  });

  return { getAuthUrl };
}
