import { UserLayout } from "@/components/layout/UserLayout";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, Package, ShoppingCart } from "lucide-react";
import { useWishlist } from "@/hooks/useWishlist";
import { useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

export default function UserWishlist() {
  const { token } = useAuth() as any;
  const { toggle, isLiked } = useWishlist();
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
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Added to cart!" });
      },
      onError: () => toast({ title: "Error adding to cart", variant: "destructive" }),
    },
  });

  return (
    <UserLayout title="Wishlist">
      <div className="space-y-4">
        <h2 className="font-bold text-xl flex items-center gap-2">
          <Heart className="h-5 w-5 text-rose-500 fill-rose-500" />
          My Wishlist
        </h2>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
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
            <p className="text-muted-foreground text-sm mb-4">Save items you love by tapping the heart icon</p>
            <Link href="/user/products">
              <Button><Package className="h-4 w-4 mr-2" />Browse Products</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {products.map((p: any) => {
              const price = parseFloat(String(p.price));
              const dp = p.discountPrice ? parseFloat(String(p.discountPrice)) : null;
              const pct = dp ? Math.round((1 - dp / price) * 100) : 0;
              const inStock = (p.stock ?? 0) > 0;
              return (
                <div key={p.id} className="rounded-xl border border-border bg-card overflow-hidden hover:shadow-md transition-shadow group relative">
                  <button
                    className="absolute top-2 right-2 z-10 bg-white/90 rounded-full p-1.5 shadow-sm"
                    onClick={() => { toggle(p.id); queryClient.invalidateQueries({ queryKey: ["wishlist"] }); }}
                  >
                    <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                  </button>
                  <Link href={`/user/products/${p.id}`}>
                    <div className="relative aspect-square bg-muted overflow-hidden">
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-primary/5">
                          <Package className="h-8 w-8 text-primary/20" />
                        </div>
                      )}
                      {pct > 0 && <div className="absolute top-2 left-2 bg-green-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">{pct}% OFF</div>}
                    </div>
                  </Link>
                  <div className="p-3">
                    <Link href={`/user/products/${p.id}`}>
                      <h4 className="font-medium text-xs line-clamp-2 hover:text-primary leading-snug mb-1">{p.name}</h4>
                    </Link>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="font-bold text-sm text-primary">₹{(dp ?? price).toLocaleString()}</span>
                      {dp && <span className="text-[10px] text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
                    </div>
                    <Button size="sm" className="w-full h-8 text-xs" disabled={!inStock}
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
    </UserLayout>
  );
}
