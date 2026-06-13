import { DeliveryLayout } from "@/components/layout/DeliveryLayout";
import { useGetDeliveryDashboard, getGetDeliveryDashboardQueryKey } from "@workspace/api-client-react";
import { CheckCircle, Package, XCircle, RotateCcw, IndianRupee } from "lucide-react";

function statusIcon(status: string) {
  if (status === "delivered") return <CheckCircle className="h-4 w-4 text-green-600" />;
  if (status === "failed_delivery") return <XCircle className="h-4 w-4 text-red-500" />;
  if (status === "return_picked") return <RotateCcw className="h-4 w-4 text-purple-500" />;
  return <Package className="h-4 w-4 text-muted-foreground" />;
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    delivered: "bg-green-100 text-green-700",
    failed_delivery: "bg-red-100 text-red-700",
    return_picked: "bg-purple-100 text-purple-700",
    cancelled: "bg-gray-100 text-gray-700",
  };
  return map[status] || "bg-gray-100 text-gray-600";
}

export default function DeliveryHistory() {
  const { data, isLoading } = useGetDeliveryDashboard({
    query: { queryKey: getGetDeliveryDashboardQueryKey(), refetchInterval: 60000 },
  });

  const history = (data?.pendingOrders ?? []).filter(o =>
    ["delivered", "return_picked", "failed_delivery", "cancelled"].includes(o.status ?? "")
  );

  const delivered = history.filter(o => o.status === "delivered").length;
  const failed = history.filter(o => o.status === "failed_delivery").length;
  const returned = history.filter(o => o.status === "return_picked").length;

  return (
    <DeliveryLayout>
      <div className="space-y-5">
        <h1 className="text-xl font-bold">Delivery History</h1>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Delivered", value: delivered, color: "text-green-600", bg: "bg-green-50" },
            { label: "Failed", value: failed, color: "text-red-500", bg: "bg-red-50" },
            { label: "Returned", value: returned, color: "text-purple-500", bg: "bg-purple-50" },
          ].map(({ label, value, color, bg }) => (
            <div key={label} className={`${bg} rounded-xl p-3 text-center`}>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* History List */}
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />)}
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <CheckCircle className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">No delivery history yet</p>
            <p className="text-xs mt-1">Completed deliveries will appear here</p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((order) => (
              <div key={order.id} className="bg-white rounded-xl border border-border p-4 flex items-center gap-3">
                <div className="shrink-0">{statusIcon(order.status ?? "")}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-semibold text-sm text-primary">{order.orderNumber}</p>
                    <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full ${statusBadge(order.status ?? "")}`}>
                      {(order.status ?? "").replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{order.shippingAddress?.fullName} — {order.shippingAddress?.city}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {new Date(order.updatedAt ?? "").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-0.5 text-primary font-bold text-sm justify-end">
                    <IndianRupee className="h-3 w-3" />{order.total?.toLocaleString()}
                  </div>
                  <p className="text-[10px] text-muted-foreground">COD</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}
