import { UserLayout } from "@/components/layout/UserLayout";
import { useListOrders, getListOrdersQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Package, ChevronRight } from "lucide-react";

export default function Orders() {
  const { data: orders, isLoading } = useListOrders();

  return (
    <UserLayout title="My Orders">
      <div className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
          </div>
        ) : !orders || orders.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-12 text-center flex flex-col items-center">
            <Package className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <h2 className="text-xl font-bold mb-2">No orders found</h2>
            <p className="text-muted-foreground mb-6">Looks like you haven't made any purchases yet.</p>
            <Link href="/products">
              <Button>Explore Products</Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="bg-card border border-border rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-4 pb-4 border-b border-border">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-bold text-lg">{order.orderNumber}</h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        order.status === 'delivered' ? 'bg-green-100 text-green-700' :
                        order.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {order.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Placed on {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-'}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-sm text-muted-foreground">Total Amount</p>
                    <p className="font-bold text-lg text-primary">₹{order.total}</p>
                  </div>
                </div>
                
                <div className="flex justify-between items-center mt-4">
                  <div className="flex -space-x-2 overflow-hidden">
                    {order.items?.slice(0, 3).map((item, i) => (
                      <div key={i} className="inline-block h-10 w-10 rounded-full border-2 border-background bg-muted overflow-hidden shrink-0">
                        {item.productImage ? (
                          <img src={item.productImage} alt="product" className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full bg-primary/20"></div>
                        )}
                      </div>
                    ))}
                    {(order.items?.length || 0) > 3 && (
                      <div className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium">
                        +{order.items!.length - 3}
                      </div>
                    )}
                  </div>
                  
                  <Link href={`/user/orders/${order.id}`}>
                    <Button variant="ghost" className="text-primary hover:text-primary hover:bg-primary/10">
                      View Details <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </UserLayout>
  );
}