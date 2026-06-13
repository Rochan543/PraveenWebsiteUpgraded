import { WholesaleLayout } from "@/components/layout/WholesaleLayout";
import { useListOrders } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Eye, Package } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  packed: "bg-indigo-100 text-indigo-700",
  out_for_delivery: "bg-orange-100 text-orange-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  return_picked: "bg-purple-100 text-purple-700",
};

export default function WholesaleOrders() {
  const { data: orders, isLoading } = useListOrders();

  return (
    <WholesaleLayout title="My Purchase History">
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 w-full rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : !orders || orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="h-14 w-14 text-muted-foreground/30 mb-4" />
          <h2 className="text-lg font-bold mb-2">No orders yet</h2>
          <p className="text-muted-foreground text-sm mb-4">Browse the wholesale catalog to get started.</p>
          <Link href="/wholesale/products">
            <Button><Package className="h-4 w-4 mr-2" />Browse Products</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="bg-card border border-border rounded-xl p-4 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-bold text-sm">{o.orderNumber}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_COLORS[o.status] ?? "bg-muted text-muted-foreground"}`}>
                      {o.status.replace(/_/g, " ").toUpperCase()}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {new Date(o.createdAt ?? "").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {(o.items ?? []).length} item{(o.items ?? []).length !== 1 ? "s" : ""}
                  </p>
                  <div className="flex gap-1 mt-2">
                    {o.items?.slice(0, 3).map((item, i) => (
                      <div key={i} className="h-8 w-8 rounded border border-border overflow-hidden bg-muted">
                        {item.productImage ? (
                          <img src={item.productImage} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full bg-primary/10" />
                        )}
                      </div>
                    ))}
                    {(o.items?.length ?? 0) > 3 && (
                      <div className="h-8 w-8 rounded border border-border bg-muted flex items-center justify-center text-[10px] font-medium">
                        +{o.items!.length - 3}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span className="font-bold text-primary">₹{Number(o.total).toLocaleString()}</span>
                  <Link href={`/wholesale/orders/${o.id}`}>
                    <Button size="sm" variant="outline" className="h-7 text-xs">
                      <Eye className="h-3 w-3 mr-1" />Details
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </WholesaleLayout>
  );
}
