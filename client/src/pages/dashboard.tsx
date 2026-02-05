import { LayoutShell } from "@/components/layout-shell";
import { StatsCard } from "@/components/stats-card";
import { useOrders } from "@/hooks/use-orders";
import { useStores } from "@/hooks/use-stores";
import { ShoppingBag, DollarSign, Store, Package } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { data: orders, isLoading: ordersLoading } = useOrders();
  const { data: stores, isLoading: storesLoading } = useStores();
  const { toast } = useToast();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("store_connected") === "true") {
      toast({
        title: "Success!",
        description: "Your Daraz store has been connected successfully.",
      });
      // Clean up URL
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, [toast]);

  // Derived Statistics
  const totalOrders = orders?.length || 0;
  const totalStores = stores?.length || 0;
  
  // Calculate total revenue (assuming price is stored as string like "PKR 1000")
  const totalRevenue = orders?.reduce((acc, order) => {
    const price = parseFloat(order.price.replace(/[^\d.]/g, '')) || 0;
    return acc + price;
  }, 0) || 0;

  const pendingOrders = orders?.filter(o => o.status === "pending").length || 0;

  // Chart Data Preparation (Orders by Store)
  const chartData = stores?.map(store => {
    const storeOrders = orders?.filter(o => o.storeId === store.id).length || 0;
    return {
      name: store.name.length > 10 ? store.name.substring(0, 10) + '...' : store.name,
      orders: storeOrders
    };
  }) || [];

  if (ordersLoading || storesLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <LayoutShell>
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="text-3xl font-display font-bold">Dashboard Overview</h1>
          <p className="text-muted-foreground mt-1">Here's what's happening across your stores today.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard 
            title="Total Orders" 
            value={totalOrders} 
            icon={ShoppingBag} 
            trend="+12%" 
            trendUp={true}
          />
          <StatsCard 
            title="Total Revenue" 
            value={`Rs. ${totalRevenue.toLocaleString()}`} 
            icon={DollarSign} 
            color="secondary"
          />
          <StatsCard 
            title="Active Stores" 
            value={totalStores} 
            icon={Store} 
            color="accent"
          />
          <StatsCard 
            title="Pending Shipment" 
            value={pendingOrders} 
            icon={Package} 
            trend="-2%" 
            trendUp={false}
          />
        </div>

        {/* Charts Section */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="glass-card border-none">
            <CardHeader>
              <CardTitle className="font-display">Orders by Store</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full mt-4">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
                      <XAxis 
                        dataKey="name" 
                        stroke="#888888" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                      />
                      <YAxis 
                        stroke="#888888" 
                        fontSize={12} 
                        tickLine={false} 
                        axisLine={false} 
                        tickFormatter={(value) => `${value}`} 
                      />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px' }}
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      />
                      <Bar dataKey="orders" fill="var(--primary)" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-none">
            <CardHeader>
              <CardTitle className="font-display">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {orders?.slice(0, 5).map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-xs font-mono text-primary">
                        {order.orderNumber.slice(-2)}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{order.orderNumber}</p>
                        <p className="text-xs text-muted-foreground">{new Date(order.createdAt!).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{order.price}</p>
                      <p className="text-xs text-muted-foreground capitalize">{order.status}</p>
                    </div>
                  </div>
                ))}
                {!orders?.length && (
                  <p className="text-sm text-muted-foreground text-center py-8">No recent activity</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </LayoutShell>
  );
}

function DashboardSkeleton() {
  return (
    <LayoutShell>
      <div className="flex flex-col gap-8">
        <div>
          <Skeleton className="h-10 w-48 mb-2" />
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 rounded-2xl" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-[400px] rounded-2xl" />
          <Skeleton className="h-[400px] rounded-2xl" />
        </div>
      </div>
    </LayoutShell>
  );
}
