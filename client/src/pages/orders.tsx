import { useState } from "react";
import { LayoutShell } from "@/components/layout-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw, Printer, Search, Filter } from "lucide-react";
import { useOrders, useSyncOrders, useGenerateLabels } from "@/hooks/use-orders";
import { useStores } from "@/hooks/use-stores";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function Orders() {
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [storeFilter, setStoreFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data: stores } = useStores();
  const { data: orders, isLoading, isRefetching } = useOrders({ 
    storeId: storeFilter === "all" ? undefined : storeFilter,
    status: statusFilter === "all" ? undefined : statusFilter,
    search: search || undefined
  });

  const { mutate: syncOrders, isPending: isSyncing } = useSyncOrders();
  const { mutate: generateLabels, isPending: isGenerating } = useGenerateLabels();

  const handleSelectAll = (checked: boolean) => {
    if (checked && orders) {
      setSelectedOrders(orders.map(o => o.id));
    } else {
      setSelectedOrders([]);
    }
  };

  const handleSelectOne = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedOrders(prev => [...prev, id]);
    } else {
      setSelectedOrders(prev => prev.filter(oid => oid !== id));
    }
  };

  const handleGenerateLabels = () => {
    if (selectedOrders.length > 0) {
      generateLabels(selectedOrders);
    }
  };

  const statusColors: Record<string, string> = {
    pending: "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20",
    ready_to_ship: "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20",
    shipped: "bg-purple-500/10 text-purple-500 hover:bg-purple-500/20",
    delivered: "bg-green-500/10 text-green-500 hover:bg-green-500/20",
    canceled: "bg-red-500/10 text-red-500 hover:bg-red-500/20",
    returned: "bg-orange-500/10 text-orange-500 hover:bg-orange-500/20",
  };

  return (
    <LayoutShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Order Management</h1>
          <p className="text-muted-foreground mt-1">Sync, process, and print labels for your orders.</p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={() => syncOrders()} 
            disabled={isSyncing}
            className="border-primary/20 hover:bg-primary/10 hover:text-primary"
          >
            <RefreshCw className={cn("mr-2 h-4 w-4", isSyncing && "animate-spin")} />
            Sync All
          </Button>
          <Button 
            onClick={handleGenerateLabels}
            disabled={selectedOrders.length === 0 || isGenerating}
            className="shadow-lg shadow-primary/20"
          >
            {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}
            Print Labels ({selectedOrders.length})
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel p-4 rounded-xl flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search order number..." 
            className="pl-9 bg-black/20 border-white/10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={storeFilter} onValueChange={setStoreFilter}>
          <SelectTrigger className="w-[180px] bg-black/20 border-white/10">
            <SelectValue placeholder="All Stores" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stores</SelectItem>
            {stores?.map(store => (
              <SelectItem key={store.id} value={String(store.id)}>{store.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] bg-black/20 border-white/10">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="ready_to_ship">Ready to Ship</SelectItem>
            <SelectItem value="shipped">Shipped</SelectItem>
            <SelectItem value="delivered">Delivered</SelectItem>
            <SelectItem value="canceled">Canceled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="glass-card rounded-xl overflow-hidden border border-white/5">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-white/5">
              <TableRow className="hover:bg-white/5 border-b border-white/5">
                <TableHead className="w-[50px]">
                  <Checkbox 
                    checked={orders && orders.length > 0 && selectedOrders.length === orders.length}
                    onCheckedChange={(checked) => handleSelectAll(!!checked)}
                    className="border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                  />
                </TableHead>
                <TableHead>Order Number</TableHead>
                <TableHead>Store</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
                    <span className="text-sm text-muted-foreground mt-2 block">Loading orders...</span>
                  </TableCell>
                </TableRow>
              ) : orders?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                    No orders found matching your filters.
                  </TableCell>
                </TableRow>
              ) : (
                orders?.map((order) => (
                  <TableRow key={order.id} className="hover:bg-white/5 border-b border-white/5 group transition-colors">
                    <TableCell>
                      <Checkbox 
                        checked={selectedOrders.includes(order.id)}
                        onCheckedChange={(checked) => handleSelectOne(order.id, !!checked)}
                        className="border-white/20 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                    </TableCell>
                    <TableCell className="font-mono font-medium text-foreground">{order.orderNumber}</TableCell>
                    <TableCell className="text-muted-foreground">{order.storeName || "Unknown"}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {format(new Date(order.createdAt!), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("capitalize border-0", statusColors[order.status.toLowerCase()] || "bg-gray-500/10 text-gray-400")}>
                        {order.status.replace(/_/g, " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{order.itemsCount} items</TableCell>
                    <TableCell className="text-right font-medium">{order.price}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <div className="p-4 border-t border-white/5 bg-white/[0.02] text-xs text-muted-foreground flex justify-between items-center">
          <span>{orders?.length || 0} orders found</span>
          <span>{selectedOrders.length} selected</span>
        </div>
      </div>
    </LayoutShell>
  );
}
