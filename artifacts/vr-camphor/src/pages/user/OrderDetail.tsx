import { useParams, useLocation } from "wouter";
import { UserLayout } from "@/components/layout/UserLayout";
import { useGetOrder, getGetOrderQueryKey, useGetOrderTracking, getGetOrderTrackingQueryKey, useGetInvoice, useGenerateInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Package, Truck, CheckCircle2, Clock, AlertCircle, FileText, Printer, Loader2, Star } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { ProductReviews } from "@/pages/user/Reviews";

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

  if (isLoading) return <div className="text-xs text-muted-foreground">Loading invoice...</div>;

  if (!invoice) {
    return (
      <Button size="sm" variant="outline" onClick={() => generate({ orderId })} disabled={generating}>
        {generating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <FileText className="h-4 w-4 mr-1" />}
        Generate Invoice
      </Button>
    );
  }

  return (
    <div className="flex gap-2 items-center flex-wrap">
      <span className="text-xs text-muted-foreground">Invoice #{invoice.invoiceNumber}</span>
      <Link href={`/user/orders/${orderId}/invoice`}>
        <Button size="sm" variant="outline">
          <Printer className="h-4 w-4 mr-1" />Download Invoice
        </Button>
      </Link>
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const orderId = id ? parseInt(id, 10) : 0;

  const { data: order, isLoading: isOrderLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  const { data: tracking, isLoading: isTrackingLoading } = useGetOrderTracking(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderTrackingQueryKey(orderId) },
  });

  const STEPS = [
    { key: "confirmed", label: "Order Confirmed" },
    { key: "packed", label: "Packed" },
    { key: "out_for_delivery", label: "Out for Delivery" },
    { key: "delivered", label: "Delivered" },
  ];

  const stepOrder = ["confirmed", "packed", "out_for_delivery", "delivered"];
  const currentStep = order?.status
    ? stepOrder.indexOf(stepOrder.find(s => order.status?.includes(s)) ?? "confirmed")
    : 0;

  return (
    <UserLayout title="Order Details">
      <div className="space-y-6">
        {isOrderLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
        ) : !order ? (
          <div className="text-center py-12">
            <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
            <h2 className="text-xl font-bold">Order not found</h2>
          </div>
        ) : (
          <>
            {/* Order Header */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-card border border-border p-6 rounded-xl shadow-sm">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2 flex-wrap">
                  Order {order.orderNumber}
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    order.status === "delivered" ? "bg-green-100 text-green-700" :
                    order.status === "cancelled" ? "bg-red-100 text-red-700" :
                    "bg-blue-100 text-blue-700"
                  }`}>
                    {order.status?.replace(/_/g, " ")}
                  </span>
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Placed on {order.createdAt ? new Date(order.createdAt).toLocaleString("en-IN") : "—"}
                </p>
                <div className="mt-3">
                  <InvoiceSection orderId={order.id} />
                </div>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-sm text-muted-foreground">Total Amount (COD)</p>
                <p className="font-bold text-2xl text-primary">₹{Number(order.total).toLocaleString()}</p>
              </div>
            </div>

            {/* ETA Banner */}
            {(order as any).expectedDeliveryDate && !["delivered","cancelled","returned","return_picked"].includes(order.status ?? "") && (
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm">
                <Clock className="h-4 w-4 text-blue-600 shrink-0" />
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
                <CardHeader className="pb-3"><CardTitle className="text-base">Order Progress</CardTitle></CardHeader>
                <CardContent>
                  <div className="relative">
                    <div className="flex justify-between relative z-10">
                      {STEPS.map((step, idx) => {
                        const done = idx <= currentStep;
                        const active = idx === currentStep;
                        return (
                          <div key={step.key} className="flex flex-col items-center gap-2 flex-1">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                              done ? "bg-primary border-primary text-primary-foreground" : "bg-background border-muted-foreground/30 text-muted-foreground"
                            } ${active ? "ring-2 ring-primary/30 ring-offset-2" : ""}`}>
                              {done ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                            </div>
                            <span className={`text-[10px] text-center font-medium leading-tight ${done ? "text-primary" : "text-muted-foreground"}`}>
                              {step.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="absolute top-4 left-0 right-0 h-0.5 bg-muted-foreground/20 -z-0">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <div className="grid md:grid-cols-3 gap-6">
              <div className="md:col-span-2 space-y-6">
                {/* Items */}
                <Card>
                  <CardHeader><CardTitle>Items Ordered</CardTitle></CardHeader>
                  <CardContent className="space-y-4">
                    {order.items?.map((item) => (
                      <div key={item.id} className="flex gap-4 items-center">
                        <div className="h-16 w-16 bg-muted rounded-lg overflow-hidden shrink-0 border border-border">
                          {item.productImage ? (
                            <img src={item.productImage} alt="product" className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full bg-primary/10 flex items-center justify-center">
                              <Package className="h-6 w-6 text-primary/40" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm leading-tight">{item.productName}</h4>
                          {item.variantColor && <p className="text-xs text-muted-foreground mt-0.5">{item.variantColor}</p>}
                          <p className="text-xs text-muted-foreground mt-1">Qty: {item.quantity}</p>
                        </div>
                        <div className="font-semibold text-sm shrink-0">
                          ₹{((item.discountPrice ?? item.price) * item.quantity).toLocaleString()}
                        </div>
                      </div>
                    ))}
                    <div className="border-t pt-3 space-y-1 text-sm">
                      <div className="flex justify-between text-muted-foreground"><span>Payment Method</span><span className="font-medium text-foreground">Cash on Delivery</span></div>
                      <div className="flex justify-between font-bold text-base"><span>Total</span><span className="text-primary">₹{Number(order.total).toLocaleString()}</span></div>
                    </div>
                  </CardContent>
                </Card>

                {/* Timeline */}
                <Card>
                  <CardHeader><CardTitle>Tracking Timeline</CardTitle></CardHeader>
                  <CardContent>
                    {isTrackingLoading ? (
                      <Skeleton className="h-32 w-full" />
                    ) : !tracking?.updates?.length ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <Clock className="h-8 w-8 mx-auto mb-2 opacity-40" />
                        <p className="text-sm">No tracking updates yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {[...tracking.updates].reverse().map((update, index, arr) => {
                          const Icon = STATUS_ICON[update.status] ?? Package;
                          const color = STATUS_COLOR[update.status] ?? "bg-primary";
                          const isLatest = index === 0;
                          return (
                            <div key={update.id} className="relative pl-8 pb-2">
                              {index !== arr.length - 1 && (
                                <div className="absolute left-[13px] top-7 bottom-[-24px] w-[2px] bg-border"></div>
                              )}
                              <div className={`absolute left-0 top-1 w-7 h-7 rounded-full flex items-center justify-center text-white ${isLatest ? color : "bg-muted-foreground/30"}`}>
                                <Icon className="w-3.5 h-3.5" />
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <h5 className="font-medium capitalize text-sm">{update.status.replace(/_/g, " ")}</h5>
                                  {isLatest && <span className="text-[10px] bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full font-bold">LATEST</span>}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">{new Date(update.updatedAt).toLocaleString("en-IN")}</p>
                                {update.note && <p className="text-sm mt-1 text-muted-foreground">{update.note}</p>}
                                {update.updatedBy && <p className="text-xs text-muted-foreground/60 mt-0.5">by {update.updatedBy}</p>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6">
                {/* Delivery Info */}
                <Card>
                  <CardHeader><CardTitle>Delivery Info</CardTitle></CardHeader>
                  <CardContent className="space-y-4 text-sm">
                    <div>
                      <h5 className="font-medium text-muted-foreground mb-2 text-xs uppercase tracking-wider">Shipping Address</h5>
                      <p className="font-medium">{order.shippingAddress?.fullName}</p>
                      <p className="text-muted-foreground">{order.shippingAddress?.addressLine1}</p>
                      {order.shippingAddress?.addressLine2 && <p className="text-muted-foreground">{order.shippingAddress.addressLine2}</p>}
                      <p className="text-muted-foreground">{order.shippingAddress?.city}, {order.shippingAddress?.state} – {order.shippingAddress?.pincode}</p>
                      <p className="mt-1">📞 {order.shippingAddress?.phone}</p>
                    </div>
                    {order.deliveryPartnerName && (
                      <div className="pt-3 border-t">
                        <h5 className="font-medium text-muted-foreground mb-2 text-xs uppercase tracking-wider">Delivery Partner</h5>
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <Truck className="w-4 h-4 text-primary" />
                          </div>
                          <span className="font-medium">{order.deliveryPartnerName}</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Return CTA */}
                {order.status === "delivered" && (
                  <Card className="border-orange-200 bg-orange-50">
                    <CardContent className="pt-4">
                      <p className="text-sm font-medium mb-2">Need to return this order?</p>
                      <p className="text-xs text-muted-foreground mb-3">Returns accepted within 7 days of delivery.</p>
                      <Link href="/user/returns">
                        <Button size="sm" variant="outline" className="w-full border-orange-400 text-orange-700 hover:bg-orange-100">
                          Request Return
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                )}

                {/* Reviews after delivery */}
                {order.status === "delivered" && order.items && order.items.length > 0 && (
                  <Card>
                    <CardHeader className="pb-2 pt-4">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                        Rate Your Purchase
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {order.items.map((item: any) => (
                        <div key={item.id}>
                          <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">{item.productName}</p>
                          <ProductReviews productId={item.productId} orderId={order.id} showAddReview={true} />
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </UserLayout>
  );
}
