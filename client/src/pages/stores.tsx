import { LayoutShell } from "@/components/layout-shell";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { useStores, useDeleteStore, useStoreAuth } from "@/hooks/use-stores";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { format } from "date-fns";

export default function Stores() {
  const { data: stores, isLoading } = useStores();
  const { mutate: deleteStore } = useDeleteStore();
  const { getAuthUrl } = useStoreAuth();

  const handleConnectStore = () => {
    getAuthUrl.mutate();
  };

  return (
    <LayoutShell>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">Store Manager</h1>
          <p className="text-muted-foreground mt-1">Connect and manage your Daraz seller accounts.</p>
        </div>
        <Button 
          onClick={handleConnectStore} 
          disabled={getAuthUrl.isPending}
          className="shadow-lg shadow-primary/20 hover:shadow-primary/40"
        >
          {getAuthUrl.isPending ? "Initializing..." : (
            <>
              <Plus className="mr-2 h-4 w-4" />
              Connect New Store
            </>
          )}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 rounded-2xl bg-card/50 animate-pulse border border-white/5" />
          ))}
        </div>
      ) : stores?.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center glass-card rounded-3xl border-dashed">
          <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <StoreIcon className="h-8 w-8 text-primary" />
          </div>
          <h3 className="text-xl font-bold font-display">No stores connected</h3>
          <p className="text-muted-foreground max-w-sm mt-2 mb-6">
            Connect your first Daraz store to start syncing orders and generating labels.
          </p>
          <Button onClick={handleConnectStore} variant="secondary">
            Connect Store Now
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stores?.map((store) => (
            <Card key={store.id} className="glass-card border-none overflow-hidden group">
              <div className="h-1.5 w-full bg-gradient-to-r from-primary to-secondary" />
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-bold">{store.name}</CardTitle>
                <div className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
              </CardHeader>
              <CardContent>
                <div className="space-y-3 mt-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Region</span>
                    <span className="font-mono">{store.region}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Seller ID</span>
                    <span className="font-mono">{store.sellerId}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Connected On</span>
                    <span>{format(new Date(store.createdAt!), 'MMM d, yyyy')}</span>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="border-t border-white/5 pt-4 flex justify-between gap-3">
                <Button variant="outline" size="sm" className="w-full text-xs" asChild>
                  <a href={`https://sellercenter.daraz.pk`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-3 w-3" />
                    Visit Seller Center
                  </a>
                </Button>
                
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="hover:bg-destructive/10 hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove Store?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will disconnect <strong>{store.name}</strong> and remove all synced orders. This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction 
                        onClick={() => deleteStore(store.id)}
                        className="bg-destructive hover:bg-destructive/90"
                      >
                        Remove
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </LayoutShell>
  );
}

function StoreIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
      <path d="M2 7h20" />
      <path d="M22 7v3a2 2 0 0 1-2 2v0a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12v0a2 2 0 0 1-2-2V7" />
    </svg>
  );
}
