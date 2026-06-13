import { useLocation } from "wouter";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { 
  useGetCart, 
  getGetCartQueryKey, 
  useUpdateCartItem, 
  useRemoveCartItem,
  useClearCart 
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated, isUser, isWholesale } = useAuth();
  
  const { data: cart, isLoading } = useGetCart({
    query: {
      enabled: isAuthenticated,
      queryKey: getGetCartQueryKey()
    }
  });

  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();

  const handleUpdateQuantity = (itemId: number, quantity: number) => {
    if (quantity < 1) return;
    updateItem.mutate({ id: itemId, data: { quantity } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
      }
    });
  };

  const handleRemove = (itemId: number) => {
    removeItem.mutate({ id: itemId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Item removed" });
      }
    });
  };

  const handleCheckout = () => {
    if (isUser) {
      setLocation("/user/checkout");
    } else if (isWholesale) {
      setLocation("/wholesale/checkout");
    }
  };

  if (!isAuthenticated) {
    return (
      <PublicLayout>
        <div className="container mx-auto px-4 py-20 flex flex-col items-center text-center">
          <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6 text-muted-foreground">
            <ShoppingBag className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-serif font-bold mb-2">Sign in to view your cart</h2>
          <p className="text-muted-foreground mb-8 max-w-md">
            Please log in or create an account to view and manage your shopping cart.
          </p>
          <div className="flex gap-4">
            <Button onClick={() => setLocation("/login")}>Sign In</Button>
            <Button variant="outline" onClick={() => setLocation("/register")}>Create Account</Button>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-8 md:py-12">
        <h1 className="font-serif text-3xl font-bold text-foreground mb-8">Your Cart</h1>
        
        {isLoading ? (
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {[1, 2].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
            </div>
            <div><Skeleton className="h-64 w-full rounded-xl" /></div>
          </div>
        ) : !cart || cart.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center bg-card rounded-2xl border border-border shadow-sm">
            <ShoppingBag className="h-16 w-16 text-muted-foreground/50 mb-6" />
            <h2 className="text-2xl font-serif font-bold text-foreground mb-2">Your cart is empty</h2>
            <p className="text-muted-foreground mb-8">Looks like you haven't added any traditional items yet.</p>
            <Button onClick={() => setLocation("/products")} size="lg">
              Start Shopping
            </Button>
          </div>
        ) : (
          <div className="grid lg:grid-cols-3 gap-8 lg:gap-12">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
                <div className="hidden md:grid grid-cols-12 gap-4 p-4 border-b border-border bg-muted/50 text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  <div className="col-span-6">Product</div>
                  <div className="col-span-3 text-center">Quantity</div>
                  <div className="col-span-2 text-right">Total</div>
                  <div className="col-span-1"></div>
                </div>
                
                <ul className="divide-y divide-border">
                  {cart.items.map((item) => (
                    <li key={item.id} className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                      <div className="col-span-1 md:col-span-6 flex gap-4">
                        <div className="h-20 w-20 rounded-md bg-muted overflow-hidden shrink-0 border border-border">
                          {item.productImage ? (
                            <img src={item.productImage} alt={item.productName || "Product"} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center bg-primary/10 text-primary">
                              <ShoppingBag className="w-8 h-8 opacity-50" />
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col justify-center">
                          <h3 className="font-medium text-foreground line-clamp-2">{item.productName}</h3>
                          {item.variantColor && (
                            <span className="text-sm text-muted-foreground mt-1">{item.variantColor}</span>
                          )}
                          <div className="md:hidden mt-2 font-bold text-primary">₹{item.discountPrice || item.price}</div>
                        </div>
                      </div>
                      
                      <div className="col-span-1 md:col-span-3 flex items-center justify-between md:justify-center">
                        <span className="md:hidden text-sm text-muted-foreground">Quantity:</span>
                        <div className="flex items-center border border-input rounded-md h-9 w-28">
                          <button 
                            className="flex-1 flex justify-center items-center text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                            onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                            disabled={updateItem.isPending && updateItem.variables?.id === item.id}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-8 text-center text-sm font-medium">
                            {updateItem.isPending && updateItem.variables?.id === item.id ? (
                              <Loader2 className="h-3 w-3 animate-spin mx-auto" />
                            ) : item.quantity}
                          </span>
                          <button 
                            className="flex-1 flex justify-center items-center text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                            onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                            disabled={updateItem.isPending && updateItem.variables?.id === item.id}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      
                      <div className="hidden md:block col-span-2 text-right font-bold text-primary">
                        ₹{(item.discountPrice || item.price) * item.quantity}
                      </div>
                      
                      <div className="col-span-1 text-right">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 -mr-2"
                          onClick={() => handleRemove(item.id)}
                          disabled={removeItem.isPending && removeItem.variables?.id === item.id}
                        >
                          {removeItem.isPending && removeItem.variables?.id === item.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              
              <div className="flex justify-between items-center">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    clearCart.mutate(undefined, {
                      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() })
                    });
                  }}
                  disabled={clearCart.isPending}
                >
                  {clearCart.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Clear Cart
                </Button>
                <Button variant="link" onClick={() => setLocation("/products")}>
                  Continue Shopping
                </Button>
              </div>
            </div>
            
            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-card border border-border rounded-xl p-6 shadow-sm sticky top-24">
                <h2 className="font-serif text-xl font-bold mb-6">Order Summary</h2>
                
                <div className="space-y-3 text-sm mb-6">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>₹{cart.subtotal}</span>
                  </div>
                  {cart.discount ? (
                    <div className="flex justify-between text-green-600">
                      <span>Discount</span>
                      <span>-₹{cart.discount}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    <span>Calculated at checkout</span>
                  </div>
                </div>
                
                <div className="border-t border-border pt-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-base">Total</span>
                    <span className="font-bold text-2xl text-primary">₹{cart.total}</span>
                  </div>
                  <p className="text-xs text-muted-foreground text-right mt-1">Inclusive of all taxes</p>
                </div>
                
                <Button 
                  className="w-full h-12 text-lg bg-accent text-accent-foreground hover:bg-accent/90" 
                  onClick={handleCheckout}
                >
                  Checkout <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                
                <div className="mt-6 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <span className="bg-muted px-2 py-1 rounded">100% Secure Checkout</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}