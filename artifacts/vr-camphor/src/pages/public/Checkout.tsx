import { useState } from "react";
import { useLocation } from "wouter";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useGetCart, useListAddresses, useCreateOrder, getGetCartQueryKey, getListAddressesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { MapPin, Plus, Truck, CheckCircle } from "lucide-react";
import AddressForm from "@/components/AddressForm";

export default function Checkout() {
  const [, navigate] = useLocation();
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [panel] = useState<"user" | "wholesale">("user");

  const { data: cart, isLoading: cartLoading } = useGetCart({ query: { queryKey: getGetCartQueryKey(), enabled: isAuthenticated } });
  const { data: addresses } = useListAddresses({ query: { queryKey: getListAddressesQueryKey(), enabled: isAuthenticated } });
  const { mutate: createOrder, isPending } = useCreateOrder({
    mutation: {
      onSuccess: (order) => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Order placed!", description: `Order ${order.orderNumber} confirmed. COD payment.` });
        navigate(`/user/orders/${order.id}`);
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed to place order", variant: "destructive" }),
    },
  });

  if (!isAuthenticated) {
    navigate("/login");
    return null;
  }

  if (cartLoading) return <PublicLayout><div className="container mx-auto py-16 text-center">Loading...</div></PublicLayout>;
  if (!cart?.items?.length) {
    return (
      <PublicLayout>
        <div className="container mx-auto py-16 text-center">
          <h2 className="text-2xl font-serif font-bold mb-4">Your cart is empty</h2>
          <Button onClick={() => navigate("/products")}>Continue Shopping</Button>
        </div>
      </PublicLayout>
    );
  }

  const defaultAddr = addresses?.find((a) => a.isDefault) ?? addresses?.[0];
  const activeAddressId = selectedAddressId ?? defaultAddr?.id ?? null;

  function handlePlaceOrder() {
    if (!activeAddressId) { toast({ title: "Select address", description: "Please add a delivery address", variant: "destructive" }); return; }
    createOrder({ data: { addressId: activeAddressId, panel, notes: undefined } });
  }

  return (
    <PublicLayout>
      <div className="container mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-3xl font-serif font-bold mb-8">Checkout</h1>
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            {/* Delivery Address */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary" />Delivery Address</CardTitle>
                <Button size="sm" variant="outline" onClick={() => setShowAddressForm((p) => !p)}>
                  <Plus className="h-4 w-4 mr-1" />{showAddressForm ? "Cancel" : "Add New"}
                </Button>
              </CardHeader>
              <CardContent>
                {showAddressForm && (
                  <div className="mb-4">
                    <AddressForm onSuccess={() => setShowAddressForm(false)} />
                  </div>
                )}
                {addresses && addresses.length > 0 ? (
                  <div className="space-y-3">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        onClick={() => setSelectedAddressId(addr.id)}
                        className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${(selectedAddressId === addr.id || (!selectedAddressId && addr.isDefault)) ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
                      >
                        <p className="font-semibold">{addr.fullName}</p>
                        <p className="text-sm text-muted-foreground">{addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ""}</p>
                        <p className="text-sm text-muted-foreground">{addr.city}, {addr.state} - {addr.pincode}</p>
                        <p className="text-sm text-muted-foreground">📞 {addr.phone}</p>
                        {addr.isDefault && <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded mt-1 inline-block">Default</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-sm">No addresses saved. Please add one.</p>
                )}
              </CardContent>
            </Card>

            {/* Payment */}
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2"><Truck className="h-5 w-5 text-primary" />Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3 p-4 rounded-lg border-2 border-primary bg-primary/5">
                  <CheckCircle className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-semibold">Cash on Delivery (COD)</p>
                    <p className="text-sm text-muted-foreground">Pay when your order arrives</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Order Summary */}
          <div>
            <Card className="sticky top-4">
              <CardHeader><CardTitle>Order Summary</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {cart.items.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      {item.productImage && <img src={item.productImage} alt={item.productName} className="h-12 w-12 rounded object-cover" />}
                      {!item.productImage && <div className="h-12 w-12 rounded bg-muted flex items-center justify-center text-xs text-muted-foreground">IMG</div>}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{item.productName}</p>
                        {item.variantColor && <p className="text-xs text-muted-foreground">{item.variantColor}</p>}
                        <p className="text-xs text-muted-foreground">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-sm font-medium">₹{((item.discountPrice ?? item.price) * item.quantity).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm"><span>Subtotal</span><span>₹{cart.subtotal?.toLocaleString()}</span></div>
                  {(cart.discount ?? 0) > 0 && <div className="flex justify-between text-sm text-green-600"><span>Discount</span><span>-₹{cart.discount?.toLocaleString()}</span></div>}
                  <div className="flex justify-between text-sm"><span>Delivery</span><span className="text-green-600">FREE</span></div>
                  <div className="flex justify-between font-bold text-lg border-t pt-2"><span>Total</span><span>₹{cart.total?.toLocaleString()}</span></div>
                </div>
                <Button className="w-full" size="lg" disabled={isPending || !activeAddressId} onClick={handlePlaceOrder}>
                  {isPending ? "Placing Order..." : "Place Order (COD)"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
