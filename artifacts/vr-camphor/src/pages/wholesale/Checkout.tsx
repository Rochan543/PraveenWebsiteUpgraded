import { useState } from "react";
import { useLocation } from "wouter";
import { WholesaleLayout } from "@/components/layout/WholesaleLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useGetCart, useListAddresses, useCreateOrder, getGetCartQueryKey, getListAddressesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { MapPin, Plus, CheckCircle, Package, Tag, Calendar, Loader2, X, Truck } from "lucide-react";
import AddressForm from "@/components/AddressForm";
import { Link } from "wouter";
import { calculateClientEta } from "@/lib/eta";

interface PromoResult {
  valid: boolean;
  discountAmount?: number;
  code?: string;
  message?: string;
}

export default function WholesaleCheckout() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoResult, setPromoResult] = useState<PromoResult | null>(null);
  const [validating, setValidating] = useState(false);

  const { data: cart, isLoading: cartLoading } = useGetCart({ query: { queryKey: getGetCartQueryKey() } });
  const { data: addresses } = useListAddresses({ query: { queryKey: getListAddressesQueryKey() } });
  const { mutate: createOrder, isPending } = useCreateOrder({
    mutation: {
      onSuccess: (order) => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Order placed!", description: `Order ${order.orderNumber} confirmed. COD on delivery.` });
        navigate(`/wholesale/orders/${order.id}`);
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed to place order", variant: "destructive" }),
    },
  });

  if (cartLoading) {
    return <WholesaleLayout title="Checkout"><div className="text-center py-16 text-muted-foreground">Loading...</div></WholesaleLayout>;
  }

  if (!cart?.items?.length) {
    return (
      <WholesaleLayout title="Checkout">
        <div className="text-center py-16">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h2 className="text-xl font-bold mb-2">Your cart is empty</h2>
          <Link href="/wholesale/products"><Button>Browse Catalog</Button></Link>
        </div>
      </WholesaleLayout>
    );
  }

  const defaultAddr = addresses?.find((a) => a.isDefault) ?? addresses?.[0];
  const activeAddressId = selectedAddressId ?? defaultAddr?.id ?? null;
  const activeAddr = addresses?.find((a) => a.id === activeAddressId) ?? null;
  const etaInfo = calculateClientEta(activeAddr?.state, activeAddr?.pincode, "wholesale");

  const subtotal = cart.subtotal ?? 0;
  const productDiscount = cart.discount ?? 0;
  const promoDiscount = promoResult?.valid ? (promoResult.discountAmount ?? 0) : 0;
  const finalTotal = Math.max(0, subtotal - Math.max(productDiscount, promoDiscount));

  async function validatePromo() {
    if (!promoCode.trim()) return;
    setValidating(true);
    try {
      const token = localStorage.getItem("vr_token");
      const params = new URLSearchParams({
        code: promoCode.trim(),
        cartTotal: String(subtotal),
        panelType: "wholesale",
      });
      const res = await fetch(`/api/promo-codes/validate?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.valid) {
        setPromoResult({ valid: true, discountAmount: data.discountAmount, code: data.code });
        toast({ title: "Promo applied!", description: `Code ${data.code} saves you ₹${data.discountAmount.toLocaleString()}` });
      } else {
        setPromoResult({ valid: false, message: data.error || "Invalid promo code" });
        toast({ title: "Invalid code", description: data.error || "This promo code is not valid", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Could not validate promo code", variant: "destructive" });
    } finally {
      setValidating(false);
    }
  }

  function clearPromo() {
    setPromoCode("");
    setPromoResult(null);
  }

  function handlePlaceOrder() {
    if (!activeAddressId) {
      toast({ title: "Select address", description: "Please add a delivery address", variant: "destructive" });
      return;
    }
    createOrder({
      data: {
        addressId: activeAddressId,
        panel: "wholesale",
        promoCode: promoResult?.valid ? promoResult.code : undefined,
        notes: undefined,
      },
    });
  }

  return (
    <WholesaleLayout title="Checkout">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-5">
          {/* Wholesale Badge */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-3 flex items-center gap-2">
            <span className="text-xs font-bold bg-primary text-primary-foreground px-2 py-0.5 rounded uppercase tracking-wider">Wholesale</span>
            <span className="text-xs text-muted-foreground">Wholesale pricing applied — COD payment</span>
          </div>

          {/* Address */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <CardTitle className="flex items-center gap-2 text-base"><MapPin className="h-4 w-4 text-primary" />Delivery Address</CardTitle>
              <Button size="sm" variant="outline" onClick={() => setShowAddressForm((p) => !p)}>
                <Plus className="h-4 w-4 mr-1" />{showAddressForm ? "Cancel" : "Add New"}
              </Button>
            </CardHeader>
            <CardContent>
              {showAddressForm && (
                <div className="mb-4">
                  <AddressForm onSuccess={() => { setShowAddressForm(false); queryClient.invalidateQueries({ queryKey: getListAddressesQueryKey() }); }} />
                </div>
              )}
              {addresses && addresses.length > 0 ? (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} onClick={() => setSelectedAddressId(addr.id)}
                      className={`p-4 rounded-xl border-2 cursor-pointer transition-colors ${(selectedAddressId === addr.id || (!selectedAddressId && addr.isDefault)) ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}>
                      <p className="font-semibold text-sm">{addr.fullName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ""}</p>
                      <p className="text-xs text-muted-foreground">{addr.city}, {addr.state} – {addr.pincode}</p>
                      <p className="text-xs text-muted-foreground">📞 {addr.phone}</p>
                      {addr.isDefault && <span className="text-[10px] bg-primary text-primary-foreground px-2 py-0.5 rounded mt-1 inline-block font-medium">Default</span>}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No addresses saved. Add one above.</p>
              )}
            </CardContent>
          </Card>

          {/* Promo Code */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-base"><Tag className="h-4 w-4 text-primary" />Promo Code</CardTitle>
            </CardHeader>
            <CardContent>
              {promoResult?.valid ? (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-xl p-3">
                  <div>
                    <p className="font-semibold text-sm text-green-700">Code "{promoResult.code}" applied!</p>
                    <p className="text-xs text-green-600">You save ₹{promoResult.discountAmount?.toLocaleString()}</p>
                  </div>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-green-700" onClick={clearPromo}><X className="h-4 w-4" /></Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter promo code"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    className="flex-1 uppercase"
                    disabled={validating}
                    onKeyDown={(e) => { if (e.key === "Enter") validatePromo(); }}
                  />
                  <Button onClick={validatePromo} disabled={!promoCode.trim() || validating} className="shrink-0">
                    {validating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Validate"}
                  </Button>
                </div>
              )}
              {promoResult && !promoResult.valid && (
                <p className="text-xs text-destructive mt-2">{promoResult.message}</p>
              )}
            </CardContent>
          </Card>

          {/* Payment */}
          <Card>
            <CardHeader className="pb-4"><CardTitle className="text-base">Payment Method</CardTitle></CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 p-4 rounded-xl border-2 border-primary bg-primary/5">
                <CheckCircle className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-semibold text-sm">Cash on Delivery (COD)</p>
                  <p className="text-xs text-muted-foreground">Pay when your wholesale order arrives</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ETA */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 text-sm space-y-1">
            <div className="flex items-center gap-2 text-blue-800">
              <Calendar className="h-4 w-4 text-blue-600 shrink-0" />
              <span><span className="font-semibold">Expected Delivery:</span> {activeAddr ? etaInfo.dateLabel : "Select an address to see ETA"}</span>
            </div>
            {activeAddr && (
              <div className="flex items-center gap-2 text-blue-700 text-xs pl-6">
                <Truck className="h-3 w-3 shrink-0" />
                <span>{etaInfo.zone} · {etaInfo.etaDays} business day{etaInfo.etaDays > 1 ? "s" : ""} · 10:00 AM – 6:00 PM</span>
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        <div>
          <Card className="sticky top-4">
            <CardHeader><CardTitle className="text-base">Order Summary</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {cart.items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    {item.productImage
                      ? <img src={item.productImage} alt={item.productName} className="h-12 w-12 rounded-lg object-cover" />
                      : <div className="h-12 w-12 rounded-lg bg-muted flex items-center justify-center"><Package className="h-5 w-5 text-muted-foreground/50" /></div>}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate">{item.productName}</p>
                      {item.variantColor && <p className="text-[10px] text-muted-foreground">{item.variantColor}</p>}
                      <p className="text-[10px] text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">₹{((item.discountPrice ?? item.price) * item.quantity).toLocaleString()}</p>
                  </div>
                ))}
              </div>
              <div className="border-t pt-3 space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
                {productDiscount > 0 && !promoResult?.valid && (
                  <div className="flex justify-between text-green-600"><span>Product Discount</span><span>-₹{productDiscount.toLocaleString()}</span></div>
                )}
                {promoResult?.valid && promoDiscount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Promo ({promoResult.code})</span>
                    <span>-₹{promoDiscount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground"><span>Delivery</span><span className="text-green-600 font-medium">FREE</span></div>
                <div className="flex justify-between font-bold text-base border-t pt-2"><span>Total (COD)</span><span className="text-primary">₹{finalTotal.toLocaleString()}</span></div>
              </div>
              <Button className="w-full" size="lg" disabled={isPending || !activeAddressId} onClick={handlePlaceOrder}>
                {isPending ? "Placing Order..." : "Place Wholesale Order (COD)"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </WholesaleLayout>
  );
}
