import { useParams, Link } from "wouter";
import { WholesaleLayout } from "@/components/layout/WholesaleLayout";
import { useGetOrder, getGetOrderQueryKey, useGetOrderTracking, getGetOrderTrackingQueryKey, useGetInvoice, useGenerateInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, Truck, CheckCircle2, Clock, AlertCircle, FileText, Printer, Loader2, Calendar } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";

const STATUS_ICON: Record<string, any> = {
  delivered: CheckCircle2,
  out_for_delivery: Truck,
  packed: Package,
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

function InvoiceSection({ orderId }: { orderId: number }) {
  const queryClient = useQueryClient();
  const { data: invoice, isLoading } = useGetInvoice(orderId, {
    query: { queryKey: getGetInvoiceQueryKey(orderId), enabled: !!orderId },
  });
  const { mutate: generate, isPending: generating } = useGenerateInvoice({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInvoiceQueryKey(orderId) });
        toast({ title: "Invoice generated!" });
      },
    },
  });

  if (isLoading) return null;

  if (!invoice) {
    return (
      <Button size="sm" variant="outline" onClick={() => generate({ orderId })} disabled={generating}>
        {generating ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <FileText className="h-3 w-3 mr-1" />}
        Generate Invoice
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-muted-foreground">#{invoice.invoiceNumber}</span>
      <Link href={`/wholesale/orders/${orderId}/invoice`}>
        <Button size="sm" variant="outline">
          <Printer className="h-3 w-3 mr-1" />Download
        </Button>
      </Link>
    </div>
  );
}

export default function WholesaleOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const orderId = id ? parseInt(id, 10) : 0;

  const { data: order, isLoading: isOrderLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  const { data: tracking, isLoading: isTrackingLoading } = useGetOrderTracking(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderTrackingQueryKey(orderId) },
  });

  const STEPS = ["confirmed", "packed", "out_for_delivery", "delivered"];
  const currentStep = order?.status ? STEPS.indexOf(STEPS.find(s => order.status?.includes(s)) ?? "confirmed") : 0;

  return (
    <WholesaleLayout title="Order Details">
      {isOrderLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      ) : !order ? (
        <div className="text-center py-12">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h2 className="text-xl font-bold">Order not found</h2>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between gap-4 bg-card border border-border p-5 rounded-xl">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold">{order.orderNumber}</h2>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                  order.status === "delivered" ? "bg-green-100 text-green-700" :
                  order.status === "cancelled" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                }`}>{order.status?.replace(/_/g, " ")}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{order.createdAt ? new Date(order.createdAt).toLocaleString("en-IN") : "—"}</p>
              <div className="mt-2"><InvoiceSection orderId={order.id} /></div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-muted-foreground">Total (COD)</p>
              <p className="text-2xl font-bold text-primary">₹{Number(order.total).toLocaleString()}</p>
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

          {/* Progress Bar */}
          {!["cancelled", "return_picked", "failed_delivery"].includes(order.status ?? "") && (
            <Card>
              <CardContent className="pt-5 pb-5">
                <div className="relative flex justify-between">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentStep;
                    const labels: Record<string, string> = { confirmed: "Confirmed", packed: "Packed", out_for_delivery: "Out for Delivery", delivered: "Delivered" };
                    return (
                      <div key={step} className="flex flex-col items-center gap-1 flex-1">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 z-10 ${done ? "bg-primary border-primary text-primary-foreground" : "bg-background border-muted-foreground/30"}`}>
                          {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5 text-muted-foreground" />}
                        </div>
                        <span className={`text-[9px] text-center font-medium ${done ? "text-primary" : "text-muted-foreground"}`}>{labels[step]}</span>
                      </div>
                    );
                  })}
                  <div className="absolute top-3.5 left-0 right-0 h-0.5 bg-muted-foreground/20">
                    <div className="h-full bg-primary transition-all" style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }} />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid md:grid-cols-3 gap-5">
            <div className="md:col-span-2 space-y-5">
              {/* Items */}
              <Card>
                <CardHeader><CardTitle className="text-base">Items Ordered</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex gap-3 items-center">
                      <div className="h-14 w-14 bg-muted rounded-lg overflow-hidden shrink-0 border">
                        {item.productImage ? <img src={item.productImage} alt="" className="h-full w-full object-cover" /> : <Package className="h-6 w-6 text-muted-foreground m-auto mt-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium text-sm">{item.productName}</h4>
                        {item.variantColor && <p className="text-xs text-muted-foreground">{item.variantColor}</p>}
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                      <span className="font-medium text-sm">₹{((item.discountPrice ?? item.price) * item.quantity).toLocaleString()}</span>
                    </div>
                  ))}
                  <div className="border-t pt-3 flex justify-between font-bold text-sm">
                    <span>Total (COD)</span><span className="text-primary">₹{Number(order.total).toLocaleString()}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Tracking */}
              <Card>
                <CardHeader><CardTitle className="text-base">Tracking Timeline</CardTitle></CardHeader>
                <CardContent>
                  {isTrackingLoading ? <Skeleton className="h-24 w-full" /> :
                   !tracking?.updates?.length ? <p className="text-sm text-muted-foreground text-center py-6">No tracking updates yet.</p> : (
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
                              <div className="flex items-center gap-2">
                                <h5 className="font-medium text-sm capitalize">{update.status.replace(/_/g, " ")}</h5>
                                {idx === 0 && <span className="text-[9px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-bold">LATEST</span>}
                              </div>
                              <p className="text-xs text-muted-foreground">{new Date(update.updatedAt).toLocaleString("en-IN")}</p>
                              {update.note && <p className="text-sm mt-0.5 text-muted-foreground">{update.note}</p>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Delivery Info */}
            <Card>
              <CardHeader><CardTitle className="text-base">Delivery Info</CardTitle></CardHeader>
              <CardContent className="text-sm space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5">Shipping Address</p>
                  <p className="font-medium">{order.shippingAddress?.fullName}</p>
                  <p className="text-muted-foreground">{order.shippingAddress?.addressLine1}</p>
                  {order.shippingAddress?.addressLine2 && <p className="text-muted-foreground">{order.shippingAddress.addressLine2}</p>}
                  <p className="text-muted-foreground">{order.shippingAddress?.city}, {order.shippingAddress?.state} – {order.shippingAddress?.pincode}</p>
                  <p className="mt-1">📞 {order.shippingAddress?.phone}</p>
                </div>
                {order.deliveryPartnerName && (
                  <div className="pt-3 border-t">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1.5">Delivery Partner</p>
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-primary" />
                      <span className="font-medium">{order.deliveryPartnerName}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </WholesaleLayout>
  );
}
