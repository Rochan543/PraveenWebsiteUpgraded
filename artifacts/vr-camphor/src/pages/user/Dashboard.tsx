import { useEffect, useState } from "react";
import { UserLayout } from "@/components/layout/UserLayout";
import { useGetUserDashboard, getGetUserDashboardQueryKey, useListProducts, useListCategories, useListFlashSales, useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingBag, CheckCircle, Clock, Zap, Star, ShoppingCart, Package, Heart, Search } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CarouselBanner } from "@/components/CarouselBanner";
import { useWishlist } from "@/hooks/useWishlist";

function Countdown({ endTime, compact }: { endTime: string; compact?: boolean }) {
  const [timeLeft, setTimeLeft] = useState("");
  useEffect(() => {
    function tick() {
      const diff = new Date(endTime).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Ended"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);
  if (timeLeft === "Ended") return null;
  if (compact) return <span className="font-mono text-[9px] font-bold bg-black/30 text-white px-1 py-0.5 rounded">{timeLeft}</span>;
  return <span className="font-mono font-bold bg-black/20 text-white px-2 py-0.5 rounded text-sm">{timeLeft}</span>;
}

function ProductCard({ product, onAddCart, liked, onToggleLike }: { product: any; onAddCart: (id: number) => void; liked: boolean; onToggleLike: (id: number) => void }) {
  const price = parseFloat(String(product.price));
  const discountPrice = product.discountPrice ? parseFloat(String(product.discountPrice)) : null;
  const inStock = (product.stock ?? 0) > 0;
  const pct = discountPrice ? Math.round((1 - discountPrice / price) * 100) : 0;

  return (
    <div className="rounded-xl border border-border bg-white overflow-hidden hover:shadow-md transition-shadow group relative">
      <button
        className="absolute top-2 right-2 z-10 bg-white/90 rounded-full p-1.5 shadow-sm"
        onClick={() => onToggleLike(product.id)}
      >
        <Heart className={`h-3.5 w-3.5 ${liked ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`} />
      </button>
      <Link href={`/user/products/${product.id}`}>
        <div className="relative aspect-square bg-muted overflow-hidden">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-primary/5">
              <Package className="h-8 w-8 text-primary/20" />
            </div>
          )}
          {pct > 0 && <div className="absolute top-2 left-2 bg-green-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">{pct}% OFF</div>}
          {!inStock && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="bg-black/70 text-white text-xs font-bold px-2 py-1 rounded">OUT OF STOCK</span>
            </div>
          )}
        </div>
      </Link>
      <div className="p-2 sm:p-3">
        <Link href={`/user/products/${product.id}`}>
          <h4 className="font-medium text-xs line-clamp-2 hover:text-primary transition-colors leading-snug mb-1">{product.name}</h4>
        </Link>
        {product.rating && (
          <div className="flex items-center gap-0.5 mb-1">
            <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
            <span className="text-[10px] text-muted-foreground">{product.rating}</span>
          </div>
        )}
        <div className="flex items-baseline gap-1 mb-2">
          <span className="font-bold text-sm text-primary">₹{(discountPrice ?? price).toLocaleString()}</span>
          {discountPrice && <span className="text-[10px] text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
        </div>
        <Button
          size="sm"
          className="w-full h-7 text-xs"
          disabled={!inStock}
          onClick={() => inStock && onAddCart(product.id)}
        >
          <ShoppingCart className="h-3 w-3 mr-1" />{inStock ? "Add to Cart" : "Out of Stock"}
        </Button>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const { isLiked, toggle } = useWishlist();

  const { data: dash, isLoading: dashLoading } = useGetUserDashboard({ query: { queryKey: getGetUserDashboardQueryKey() } });
  const { data: productsData, isLoading: productsLoading } = useListProducts({ limit: 50, panel: "user" });
  const { data: categories } = useListCategories();
  const { data: flashSales } = useListFlashSales();

  const activeSale = Array.isArray(flashSales) ? flashSales.find((s) => {
    const now = Date.now();
    return s.isActive && new Date(s.startTime).getTime() <= now && new Date(s.endTime).getTime() > now;
  }) : undefined;

  const { mutate: addToCart } = useAddCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Added to cart!" });
      },
      onError: () => toast({ title: "Error adding to cart", variant: "destructive" }),
    },
  });

  const filteredProducts = productsData?.products?.filter((p) =>
    !search || p.name.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <UserLayout title="Dashboard">
      <div className="space-y-4 sm:space-y-5">
        {/* Search bar */}
        <div className="flex items-center gap-2 bg-muted/60 rounded-xl px-3 py-2.5 border border-border/50">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Search products..."
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-muted-foreground hover:text-foreground text-xs">✕</button>
          )}
        </div>

        {/* Carousel */}
        <CarouselBanner panel="user" />

        {/* Category Row — compact */}
        {categories && categories.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-sm">Shop by Category</h3>
              <Link href="/user/products" className="text-xs text-primary hover:underline">See all</Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1">
              {categories.map((cat: any) => (
                <Link key={cat.id} href={`/user/products?category=${cat.id}`} className="flex flex-col items-center gap-1 shrink-0 w-16">
                  <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full overflow-hidden bg-primary/10 border-2 border-primary/10 shadow-sm">
                    {cat.imageUrl ? (
                      <img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-primary font-serif text-lg">{cat.name.charAt(0)}</div>
                    )}
                  </div>
                  <span className="text-[9px] sm:text-[10px] font-medium text-center leading-tight line-clamp-2">{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Flash Sale Banner */}
        {activeSale && (
          <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="h-5 w-5 shrink-0 animate-pulse" />
              <div className="min-w-0">
                <p className="font-bold text-sm leading-tight truncate">{activeSale.title}</p>
                <p className="text-white/80 text-xs">{activeSale.discountPercent}% off on selected items</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Countdown endTime={activeSale.endTime} />
              <Link href="/user/products">
                <Button size="sm" variant="secondary" className="text-orange-700 font-bold h-7 text-xs">Shop</Button>
              </Link>
            </div>
          </div>
        )}

        {/* Flash Sale Products */}
        {activeSale && (activeSale.productIds?.length ?? 0) > 0 && (() => {
          const saleProducts = (productsData?.products ?? []).filter((p: any) => activeSale.productIds?.includes(p.id));
          if (saleProducts.length === 0) return null;
          const mult = 1 - (activeSale.discountPercent ?? 0) / 100;
          const pct = activeSale.discountPercent ?? 0;
          return (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Zap className="h-4 w-4 text-orange-500 shrink-0 animate-pulse" />
                <h3 className="font-bold text-sm text-orange-600 uppercase tracking-wide">Flash Sale</h3>
                <div className="ml-auto">
                  <Countdown endTime={activeSale.endTime} />
                </div>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
                {saleProducts.map((p: any) => {
                  const price = parseFloat(String(p.price));
                  const salePrice = Math.round(price * mult);
                  return (
                    <Link key={p.id} href={`/user/products/${p.id}`} className="shrink-0 w-28 sm:w-36">
                      <div className="rounded-xl border bg-white overflow-hidden shadow-sm relative hover:shadow-md transition-shadow">
                        <div className="absolute top-1 left-1 z-10 bg-orange-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <Zap className="h-2.5 w-2.5" />FLASH
                        </div>
                        <div className="absolute top-1 right-1 z-10 bg-green-600 text-white text-[9px] font-bold px-1 py-0.5 rounded">{pct}%</div>
                        <div className="aspect-square bg-muted overflow-hidden">
                          {p.images?.[0] ? (
                            <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center">
                              <Package className="h-8 w-8 text-primary/20" />
                            </div>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="text-[10px] line-clamp-2 font-medium leading-tight mb-1">{p.name}</p>
                          <p className="font-bold text-xs text-orange-600">₹{salePrice.toLocaleString()}</p>
                          <p className="text-[10px] text-muted-foreground line-through">₹{price.toLocaleString()}</p>
                          <div className="mt-1">
                            <Countdown endTime={activeSale.endTime} compact />
                          </div>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { label: "Orders", value: dash?.totalOrders ?? 0, icon: ShoppingBag, color: "text-primary", bg: "bg-primary/10" },
            { label: "Pending", value: dash?.pendingOrders ?? 0, icon: Clock, color: "text-orange-500", bg: "bg-orange-50" },
            { label: "Delivered", value: dash?.deliveredOrders ?? 0, icon: CheckCircle, color: "text-green-600", bg: "bg-green-50" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className="shadow-none">
              <CardContent className="pt-3 pb-3 text-center px-2">
                <div className={`h-8 w-8 rounded-full ${bg} flex items-center justify-center mx-auto mb-1`}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
                {dashLoading ? <Skeleton className="h-6 w-8 mx-auto" /> : <p className="text-xl font-bold">{value}</p>}
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Product Grid */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">{search ? `Results for "${search}"` : "For You"}</h3>
            <Link href="/user/products" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          {productsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="rounded-xl border bg-card overflow-hidden">
                  <Skeleton className="aspect-square w-full" />
                  <div className="p-3 space-y-1"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : !filteredProducts.length ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>{search ? "No products match your search" : "No products available"}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              {filteredProducts.map((p: any) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  liked={isLiked(p.id)}
                  onToggleLike={toggle}
                  onAddCart={(id) => addToCart({ data: { productId: id, quantity: 1 } })}
                />
              ))}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        {(dash?.recentOrders?.length ?? 0) > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Recent Orders</h3>
              <Link href="/user/orders" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            <div className="space-y-2">
              {dash?.recentOrders?.slice(0, 3).map((order) => (
                <Link key={order.id} href={`/user/orders/${order.id}`}>
                  <div className="flex items-center justify-between p-3 sm:p-4 bg-card border border-border rounded-xl hover:bg-muted/30 transition-colors">
                    <div>
                      <p className="font-medium text-sm">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{new Date(order.createdAt ?? "").toLocaleDateString("en-IN")}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm text-primary">₹{Number(order.total).toLocaleString()}</p>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                        order.status === "delivered" ? "bg-green-100 text-green-700" :
                        order.status === "cancelled" ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
                      }`}>{order.status?.replace(/_/g, " ")}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  );
}
