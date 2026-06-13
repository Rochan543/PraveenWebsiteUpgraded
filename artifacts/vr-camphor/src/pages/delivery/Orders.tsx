import { useState } from "react";
import { DeliveryLayout } from "@/components/layout/DeliveryLayout";
import { Button } from "@/components/ui/button";
import {
  useGetDeliveryDashboard, useUpdateOrderStatus,
  getGetDeliveryDashboardQueryKey, useGetInvoice, useGenerateInvoice, getGetInvoiceQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Package, History, Printer, ChevronDown, ChevronUp, Phone, MapPin, IndianRupee } from "lucide-react";

const STATUSES = [
  { value: "packed", label: "Packed", cls: "bg-indigo-600 border-indigo-600 text-white" },
  { value: "out_for_delivery", label: "Out for Delivery", cls: "bg-orange-500 border-orange-500 text-white" },
  { value: "delivered", label: "Delivered", cls: "bg-green-600 border-green-600 text-white" },
  { value: "return_picked", label: "Return Picked", cls: "bg-purple-600 border-purple-600 text-white" },
  { value: "failed_delivery", label: "Failed", cls: "bg-red-600 border-red-600 text-white" },
];

function statusBadge(status: string) {
  const map: Record<string, string> = {
    delivered: "bg-green-100 text-green-700",
    out_for_delivery: "bg-orange-100 text-orange-700",
    packed: "bg-indigo-100 text-indigo-700",
    return_picked: "bg-purple-100 text-purple-700",
    failed_delivery: "bg-red-100 text-red-700",
    confirmed: "bg-blue-100 text-blue-700",
    pending: "bg-yellow-100 text-yellow-700",
    assigned: "bg-cyan-100 text-cyan-700",
  };
  return map[status] || "bg-gray-100 text-gray-700";
}

function InvoiceBtn({ orderId }: { orderId: number }) {
  const qc = useQueryClient();
  const { data: invoice } = useGetInvoice(orderId, { query: { queryKey: getGetInvoiceQueryKey(orderId) } });
  const { mutate: gen, isPending } = useGenerateInvoice({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetInvoiceQueryKey(orderId) });
        window.open(`/admin/orders/${orderId}/invoice`, "_blank");
      },
    },
  });
  return (
    <Button size="sm" variant="outline" disabled={isPending}
      onClick={() => invoice ? window.open(`/admin/orders/${orderId}/invoice`, "_blank") : gen({ orderId })}>
      <Printer className="h-3.5 w-3.5 mr-1" />Invoice
    </Button>
  );
}

export default function DeliveryOrders() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"active" | "history">("active");
  const [expanded, setExpanded] = useState<number | null>(null);

  const { data, isLoading } = useGetDeliveryDashboard({
    query: { queryKey: getGetDeliveryDashboardQueryKey(), refetchInterval: 30000 },
  });

  const { mutate: updateStatus, isPending: updating } = useUpdateOrderStatus({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetDeliveryDashboardQueryKey() });
        toast({ title: "Status updated!" });
      },
      onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
    },
  });

  const all = data?.pendingOrders ?? [];
  const active = all.filter(o => !["delivered", "return_picked", "failed_delivery", "cancelled"].includes(o.status ?? ""));
  const history = all.filter(o => ["delivered", "return_picked", "failed_delivery", "cancelled"].includes(o.status ?? ""));
  const orders = tab === "active" ? active : history;

  return (
    <DeliveryLayout>
      <div className="space-y-4">
        <h1 className="text-xl font-bold">My Orders</h1>

        <div className="flex gap-1 bg-muted rounded-lg p-1">
          <button
            onClick={() => setTab("active")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === "active" ? "bg-background shadow text-foreground" : "text-muted-foreground"}`}
          >
            <Package className="h-3.5 w-3.5" />Active ({active.length})
          </button>
          <button
            onClick={() => setTab("history")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === "history" ? "bg-background shadow text-foreground" : "text-muted-foreground"}`}
          >
            <History className="h-3.5 w-3.5" />History ({history.length})
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">{tab === "active" ? "No active deliveries" : "No delivery history yet"}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => (
              <div key={order.id} className="bg-white rounded-xl border border-border overflow-hidden shadow-sm">
                <div
                  className="p-4 flex items-start justify-between gap-3 cursor-pointer"
                  onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-bold text-primary text-sm">{order.orderNumber}</p>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${statusBadge(order.status ?? "")}`}>
                        {(order.status ?? "").replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-sm font-medium truncate">{order.shippingAddress?.fullName}</p>
                    <p className="text-xs text-muted-foreground truncate">{order.shippingAddress?.addressLine1}, {order.shippingAddress?.city}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <IndianRupee className="h-3 w-3 text-primary" />
                      <span className="text-sm font-bold text-primary">{order.total?.toLocaleString()}</span>
                      <span className="text-xs text-muted-foreground">(COD)</span>
                    </div>
                  </div>
                  {expanded === order.id
                    ? <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />
                    : <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 mt-1" />}
                </div>

                {expanded === order.id && (
                  <div className="px-4 pb-4 pt-2 border-t bg-gray-50 space-y-4">
                    <div className="space-y-1.5 text-sm">
                      <a href={`tel:${order.shippingAddress?.phone}`} className="flex items-center gap-2 text-primary font-medium">
                        <Phone className="h-3.5 w-3.5" />{order.shippingAddress?.phone}
                      </a>
                      <div className="flex items-start gap-2 text-xs text-muted-foreground">
                        <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/60" />
                        <span>
                          {order.shippingAddress?.addressLine1}
                          {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""},&nbsp;
                          {order.shippingAddress?.city}, {order.shippingAddress?.state}&nbsp;–&nbsp;{order.shippingAddress?.pincode}
                        </span>
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">Items</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(order.items ?? []).map(item => (
                          <span key={item.id} className="text-xs bg-white border rounded px-2 py-0.5">
                            {item.productName} ×{item.quantity}
                          </span>
                        ))}
                      </div>
                    </div>

                    {tab === "active" && (
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Update Status</p>
                        <div className="flex flex-wrap gap-1.5">
                          {STATUSES.map(s => (
                            <Button
                              key={s.value}
                              size="sm"
                              disabled={updating || order.status === s.value}
                              variant={order.status === s.value ? "default" : "outline"}
                              className={`h-7 text-[11px] ${order.status === s.value ? s.cls : ""}`}
                              onClick={() => updateStatus({ id: order.id, data: { status: s.value } })}
                            >
                              {s.label}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}

                    <InvoiceBtn orderId={order.id} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}
