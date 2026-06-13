import { useState } from "react";
import { DeliveryLayout } from "@/components/layout/DeliveryLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  useGetDeliveryDashboard, useUpdateOrderStatus,
  getGetDeliveryDashboardQueryKey, useGetInvoice, useGenerateInvoice, getGetInvoiceQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Package, CheckCircle, Truck, Printer, ChevronDown, ChevronUp, Phone, MapPin, IndianRupee, Calendar } from "lucide-react";
import { Link } from "wouter";

const DELIVERY_STATUSES = [
  { value: "packed", label: "Packed", color: "bg-indigo-600 border-indigo-600 text-white" },
  { value: "out_for_delivery", label: "Out for Delivery", color: "bg-orange-500 border-orange-500 text-white" },
  { value: "delivered", label: "Delivered", color: "bg-green-600 border-green-600 text-white" },
  { value: "return_picked", label: "Return Picked", color: "bg-purple-600 border-purple-600 text-white" },
  { value: "failed_delivery", label: "Failed", color: "bg-red-600 border-red-600 text-white" },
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

function InvoiceButton({ orderId }: { orderId: number }) {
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

export default function DeliveryDashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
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

  const allOrders = data?.pendingOrders ?? [];
  const activeOrders = allOrders.filter(o =>
    !["delivered", "return_picked", "failed_delivery", "cancelled"].includes(o.status ?? "")
  );
  const doneToday = data?.deliveredToday ?? 0;
  const totalDone = data?.totalDelivered ?? 0;
  const assigned = data?.assignedOrders ?? 0;

  return (
    <DeliveryLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold">Welcome, {user?.name?.split(" ")[0]} 👋</h1>
          <p className="text-sm text-muted-foreground">Here are your today's deliveries</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Assigned", value: assigned, icon: Package, color: "text-primary", bg: "bg-primary/10" },
            { label: "Today", value: doneToday, icon: CheckCircle, color: "text-green-600", bg: "bg-green-50" },
            { label: "Total", value: totalDone, icon: Truck, color: "text-blue-600", bg: "bg-blue-50" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className="shadow-none">
              <CardContent className="pt-3 pb-3 text-center">
                <div className={`h-8 w-8 rounded-full ${bg} flex items-center justify-center mx-auto mb-1`}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
                <p className="text-xl font-bold">{isLoading ? "—" : value}</p>
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Quick Links */}
        <div className="grid grid-cols-2 gap-3">
          <Link href="/delivery/orders">
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-center gap-3 hover:bg-primary/10 transition-colors">
              <Package className="h-5 w-5 text-primary shrink-0" />
              <div>
                <p className="font-semibold text-sm">All Orders</p>
                <p className="text-xs text-muted-foreground">{activeOrders.length} active</p>
              </div>
            </div>
          </Link>
          <Link href="/delivery/history">
            <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-3 hover:bg-green-100 transition-colors">
              <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
              <div>
                <p className="font-semibold text-sm">History</p>
                <p className="text-xs text-muted-foreground">{totalDone} delivered</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Active Orders */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-sm">Active Deliveries</h2>
            <span className="text-xs bg-primary text-primary-foreground rounded-full px-2 py-0.5 font-medium">{activeOrders.length}</span>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}
            </div>
          ) : activeOrders.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No active deliveries assigned</p>
              <p className="text-xs mt-1">New orders will appear here when assigned</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeOrders.map((order) => (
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
                        <a href={`tel:${order.shippingAddress?.phone}`}
                          className="flex items-center gap-2 text-primary font-medium">
                          <Phone className="h-3.5 w-3.5" />{order.shippingAddress?.phone}
                        </a>
                        <div className="flex items-start gap-2 text-muted-foreground text-xs">
                          <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-primary/60" />
                          <span>
                            {order.shippingAddress?.addressLine1}
                            {order.shippingAddress?.addressLine2 ? `, ${order.shippingAddress.addressLine2}` : ""},&nbsp;
                            {order.shippingAddress?.city}, {order.shippingAddress?.state}&nbsp;–&nbsp;{order.shippingAddress?.pincode}
                          </span>
                        </div>
                      </div>

                      {(order as any).expectedDeliveryDate && (
                        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-xs text-blue-800">
                          <Calendar className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                          <span>
                            <span className="font-semibold">Expected:</span>{" "}
                            {new Date((order as any).expectedDeliveryDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                            {(order as any).expectedDeliveryTimeSlot ? ` · ${(order as any).expectedDeliveryTimeSlot}` : ""}
                          </span>
                        </div>
                      )}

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

                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">Update Status</p>
                        <div className="flex flex-wrap gap-1.5">
                          {DELIVERY_STATUSES.map(s => (
                            <Button
                              key={s.value}
                              size="sm"
                              disabled={updating || order.status === s.value}
                              variant={order.status === s.value ? "default" : "outline"}
                              className={`h-7 text-[11px] ${order.status === s.value ? s.color : ""}`}
                              onClick={() => updateStatus({ id: order.id, data: { status: s.value } })}
                            >
                              {s.label}
                            </Button>
                          ))}
                        </div>
                      </div>

                      <InvoiceButton orderId={order.id} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DeliveryLayout>
  );
}
