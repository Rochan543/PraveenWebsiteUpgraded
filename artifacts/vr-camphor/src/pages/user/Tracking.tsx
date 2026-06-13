import { useParams } from "wouter";
import { UserLayout } from "@/components/layout/UserLayout";
import { useGetOrder, getGetOrderQueryKey, useGetOrderTracking, getGetOrderTrackingQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Truck, CheckCircle2, Clock, AlertCircle, MapPin, Phone, Calendar } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

const STATUS_ICON: Record<string, any> = {
  delivered: CheckCircle2,
  out_for_delivery: Truck,
  packed: Package,
  confirmed: CheckCircle2,
  return_picked: Package,
  failed_delivery: AlertCircle,
};

const STATUS_COLOR: Record<string, string> = {
  delivered: "bg-green-500",
  out_for_delivery: "bg-orange-500",
  packed: "bg-indigo-500",
  return_picked: "bg-purple-500",
  failed_delivery: "bg-red-500",
  confirmed: "bg-primary",
};

const STEPS = [
  { key: "confirmed", label: "Order Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

export default function UserTracking() {
  const { id } = useParams<{ id: string }>();
  const orderId = id ? parseInt(id, 10) : 0;

  const { data: order, isLoading: orderLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  const { data: tracking, isLoading: trackingLoading } = useGetOrderTracking(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderTrackingQueryKey(orderId), refetchInterval: 60000 },
  });

  const stepOrder = STEPS.map(s => s.key);
  const currentStep = order?.status
    ? Math.max(0, stepOrder.findIndex(s => order.status === s || order.status?.includes(s)))
    : 0;

  return (
    <UserLayout title="Order Tracking">
      <div className="space-y-5">
        <Link href={`/user/orders/${orderId}`}>
          <Button variant="ghost" size="sm" className="text-muted-foreground">&larr; Back to Order</Button>
        </Link>

        {orderLoading ? (
          <div className="space-y-4"><Skeleton className="h-24 w-full rounded-xl" /><Skeleton className="h-48 w-full rounded-xl" /></div>
        ) : !order ? (
          <div className="text-center py-12">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <h2 className="text-xl font-bold">Order not found</h2>
          </div>
        ) : (
          <>
            {/* Order Header */}
            <div className="bg-card border border-border rounded-xl p-5">
              <div className="flex justify-between items-start flex-wrap gap-3">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Order</p>
                  <h2 className="text-lg font-bold">{order.orderNumber}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Placed {order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-IN") : "—"}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                  order.status === "delivered" ? "bg-green-100 text-green-700" :
                  order.status === "cancelled" ? "bg-red-100 text-red-700" :
                  order.status === "out_for_delivery" ? "bg-orange-100 text-orange-700" :
                  "bg-blue-100 text-blue-700"
                }`}>{order.status?.replace(/_/g, " ")}</span>
              </div>
            </div>

            {/* ETA Banner */}
            {(order as any).expectedDeliveryDate && !["delivered","cancelled","returned","return_picked"].includes(order.status ?? "") && (
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm">
                <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
                <span className="text-blue-800">
                  <span className="font-semibold">Expected Delivery:</span>{" "}
                  {new Date((order as any).expectedDeliveryDate).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
                  {(order as any).expectedDeliveryTimeSlot ? ` between ${(order as any).expectedDeliveryTimeSlot}` : ""}
                </span>
              </div>
            )}

            {/* Progress Stepper */}
            {!["cancelled", "return_picked", "failed_delivery"].includes(order.status ?? "") && (
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Order Progress</CardTitle></CardHeader>
                <CardContent className="pb-5">
                  <div className="relative flex justify-between">
                    {STEPS.map((step, idx) => {
                      const done = idx <= currentStep;
                      const active = idx === currentStep;
                      return (
                        <div key={step.key} className="flex flex-col items-center gap-2 flex-1">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 z-10 transition-colors ${done ? "bg-primary border-primary text-primary-foreground" : "bg-background border-muted-foreground/30 text-muted-foreground"} ${active ? "ring-2 ring-primary/30 ring-offset-2" : ""}`}>
                            {done ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                          </div>
                          <span className={`text-[10px] text-center font-medium leading-tight ${done ? "text-primary" : "text-muted-foreground"}`}>{step.label}</span>
                        </div>
                      );
                    })}
                    <div className="absolute top-4 left-0 right-0 h-0.5 bg-muted-foreground/20">
                      <div className="h-full bg-primary transition-all" style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }} />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid md:grid-cols-2 gap-5">
              {/* Timeline */}
              <Card>
                <CardHeader><CardTitle className="text-sm">Tracking Timeline</CardTitle></CardHeader>
                <CardContent>
                  {trackingLoading ? <Skeleton className="h-32 w-full" /> :
                   !tracking?.updates?.length ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Clock className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No tracking updates yet.</p>
                      <p className="text-xs mt-1 opacity-60">Updates appear here once your order is processed.</p>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {[...tracking.updates].reverse().map((update, idx, arr) => {
                        const Icon = STATUS_ICON[update.status] ?? Package;
                        const color = STATUS_COLOR[update.status] ?? "bg-primary";
                        return (
                          <div key={update.id} className="relative pl-8">
                            {idx !== arr.length - 1 && <div className="absolute left-[13px] top-7 bottom-[-20px] w-[2px] bg-border" />}
                            <div className={`absolute left-0 top-1 w-7 h-7 rounded-full flex items-center justify-center text-white ${idx === 0 ? color : "bg-muted-foreground/30"}`}>
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h5 className="font-medium text-sm capitalize">{update.status.replace(/_/g, " ")}</h5>
                                {idx === 0 && <span className="text-[10px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-bold">LATEST</span>}
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">{new Date(update.updatedAt).toLocaleString("en-IN")}</p>
                              {update.note && <p className="text-sm mt-1 text-muted-foreground">{update.note}</p>}
                              {update.updatedBy && <p className="text-xs text-muted-foreground/60">by {update.updatedBy}</p>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Delivery Info */}
              <Card>
                <CardHeader><CardTitle className="text-sm">Delivery Info</CardTitle></CardHeader>
                <CardContent className="space-y-4 text-sm">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span className="font-medium text-xs uppercase tracking-wider text-muted-foreground">Shipping Address</span>
                    </div>
                    <p className="font-medium">{order.shippingAddress?.fullName}</p>
                    <p className="text-muted-foreground text-xs mt-0.5">{order.shippingAddress?.addressLine1}</p>
                    {order.shippingAddress?.addressLine2 && <p className="text-muted-foreground text-xs">{order.shippingAddress.addressLine2}</p>}
                    <p className="text-muted-foreground text-xs">{order.shippingAddress?.city}, {order.shippingAddress?.state} – {order.shippingAddress?.pincode}</p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <Phone className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{order.shippingAddress?.phone}</span>
                    </div>
                  </div>
                  {order.deliveryPartnerName && (
                    <div className="pt-3 border-t">
                      <div className="flex items-center gap-2 mb-2">
                        <Truck className="h-4 w-4 text-primary" />
                        <span className="font-medium text-xs uppercase tracking-wider text-muted-foreground">Delivery Partner</span>
                      </div>
                      <p className="font-medium">{order.deliveryPartnerName}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </UserLayout>
  );
}
