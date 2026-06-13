import { useLocation } from "wouter";
import { UserLayout } from "@/components/layout/UserLayout";
import { useGetCart, getGetCartQueryKey, useUpdateCartItem, useRemoveCartItem } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Package, Trash2, Plus, Minus } from "lucide-react";
import { Link } from "wouter";

export default function UserCart() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useGetCart({ query: { queryKey: getGetCartQueryKey() } });

  const { mutate: updateItem } = useUpdateCartItem({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() }),
      onError: () => toast({ title: "Error updating cart", variant: "destructive" }),
    },
  });

  const { mutate: removeItem } = useRemoveCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Item removed" });
      },
      onError: () => toast({ title: "Error removing item", variant: "destructive" }),
    },
  });

  if (isLoading) {
    return (
      <UserLayout title="My Cart">
        <div className="space-y-4">
          {Array.from({length: 3}).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}
        </div>
      </UserLayout>
    );
  }

  if (!cart?.items?.length) {
    return (
      <UserLayout title="My Cart">
        <div className="text-center py-16">
          <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
          <h2 className="text-xl font-bold mb-2">Your cart is empty</h2>
          <p className="text-muted-foreground mb-6">Browse products and add items to your cart</p>
          <Link href="/user/products"><Button>Browse Products</Button></Link>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout title="My Cart">
      <div className="space-y-6">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {cart.items.map((item) => {
              const price = item.discountPrice ?? item.price;
              return (
                <div key={item.id} className="flex gap-4 p-4 bg-card border border-border rounded-xl">
                  <div className="h-20 w-20 rounded-lg overflow-hidden bg-muted shrink-0 border border-border">
                    {item.productImage ? (
                      <img src={item.productImage} alt={item.productName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center">
                        <Package className="h-8 w-8 text-muted-foreground/30" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm line-clamp-2 leading-snug">{item.productName}</h4>
                    {item.variantColor && <p className="text-xs text-muted-foreground mt-0.5">{item.variantColor}</p>}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => item.quantity > 1 && updateItem({ id: item.id, data: { quantity: item.quantity - 1 } })}
                          className="h-7 w-7 rounded-lg border border-border flex items-center justify-center hover:bg-muted disabled:opacity-50"
                          disabled={item.quantity <= 1}
                        ><Minus className="h-3 w-3" /></button>
                        <span className="text-sm font-medium w-8 text-center">{item.quantity}</span>
                        <button
                          onClick={() => updateItem({ id: item.id, data: { quantity: item.quantity + 1 } })}
                          className="h-7 w-7 rounded-lg border border-border flex items-center justify-center hover:bg-muted"
                        ><Plus className="h-3 w-3" /></button>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-primary">₹{(price * item.quantity).toLocaleString()}</span>
                        <button
                          onClick={() => removeItem({ id: item.id })}
                          className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-500 hover:bg-red-50 transition-colors"
                        ><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div>
            <div className="bg-card border border-border rounded-xl p-5 sticky top-4 space-y-4">
              <h3 className="font-bold text-lg">Order Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal ({cart.items.length} items)</span>
                  <span>₹{cart.subtotal?.toLocaleString()}</span>
                </div>
                {(cart.discount ?? 0) > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-₹{cart.discount?.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery</span>
                  <span className="text-green-600 font-medium">FREE</span>
                </div>
                <div className="flex justify-between font-bold text-base border-t pt-3">
                  <span>Total</span>
                  <span className="text-primary">₹{cart.total?.toLocaleString()}</span>
                </div>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 text-xs text-orange-800">
                Cash on Delivery — Pay when order arrives
              </div>
              <Button className="w-full" size="lg" onClick={() => navigate("/user/checkout")}>
                Proceed to Checkout
              </Button>
              <Link href="/user/products">
                <Button variant="outline" className="w-full">Continue Shopping</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </UserLayout>
  );
}
