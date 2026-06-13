import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, Package, ShoppingCart } from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { toast } from "@/hooks/use-toast";
import { ChatWidget } from "@/components/ChatWidget";
import { BottomNav } from "@/components/layout/BottomNav";

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

export default function WholesaleWishlist() {
  const { token } = useAuth() as any;
  const { toggle } = useWishlist();
  const queryClient = useQueryClient();

  const { data: products, isLoading } = useQuery<any[]>({
    queryKey: ["wishlist"],
    queryFn: async () => {
      const r = await fetch(`${BASE()}/api/wishlist`, { headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const { mutate: addToCart } = useAddCartItem({
    mutation: {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() }); toast({ title: "Added to cart!" }); },
      onError: () => toast({ title: "Error adding to cart", variant: "destructive" }),
    },
  });

  return (
    <div className="flex min-h-screen flex-col bg-muted/30 pb-16">
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-md">
        <div className="container mx-auto flex h-14 items-center px-4 gap-3">
          <Link href="/wholesale/dashboard" className="text-primary-foreground/70 hover:text-primary-foreground">←</Link>
          <h1 className="font-bold text-lg">My Wishlist</h1>
        </div>
      </header>

      <div className="container mx-auto px-4 py-4">
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl border bg-card overflow-hidden">
                <Skeleton className="aspect-square w-full" />
                <div className="p-3 space-y-1"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
              </div>
            ))}
          </div>
        ) : !products?.length ? (
          <div className="text-center py-16">
            <Heart className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
            <h3 className="font-semibold text-lg mb-1">Your wishlist is empty</h3>
            <p className="text-muted-foreground text-sm mb-4">Save products you love</p>
            <Link href="/wholesale/products"><Button>Browse Catalog</Button></Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {products.map((p: any) => {
              const price = parseFloat(String(p.price));
              const dp = p.discountPrice ? parseFloat(String(p.discountPrice)) : null;
              const inStock = (p.stock ?? 0) > 0;
              return (
                <div key={p.id} className="rounded-xl border bg-card overflow-hidden hover:shadow-md transition-shadow relative">
                  <button
                    className="absolute top-2 right-2 z-10 bg-white/90 rounded-full p-1.5 shadow-sm"
                    onClick={() => { toggle(p.id); queryClient.invalidateQueries({ queryKey: ["wishlist"] }); }}
                  >
                    <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                  </button>
                  <Link href={`/wholesale/products/${p.id}`}>
                    <div className="aspect-square bg-muted overflow-hidden">
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-primary/5">
                          <Package className="h-8 w-8 text-primary/20" />
                        </div>
                      )}
                    </div>
                  </Link>
                  <div className="p-3">
                    <p className="font-medium text-xs line-clamp-2 mb-1">{p.name}</p>
                    <p className="font-bold text-sm text-primary">₹{(dp ?? price).toLocaleString()}</p>
                    {dp && <p className="text-[10px] text-muted-foreground line-through">₹{price.toLocaleString()}</p>}
                    <Button size="sm" className="w-full mt-2 h-7 text-xs" disabled={!inStock}
                      onClick={() => inStock && addToCart({ data: { productId: p.id, quantity: 1 } })}>
                      <ShoppingCart className="h-3 w-3 mr-1" />{inStock ? "Add to Cart" : "Out of Stock"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <ChatWidget />
      <BottomNav />
    </div>
  );
}
