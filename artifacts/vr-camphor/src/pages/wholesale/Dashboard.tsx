import { useEffect, useState } from "react";
import { Link } from "wouter";
import {
  useGetUserDashboard, getGetUserDashboardQueryKey, useListProducts, useListCategories,
  useListFlashSales, useAddCartItem, getGetCartQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ShoppingBag, Package, ShoppingCart, Zap, Star, Heart, Tag, Home, Search
} from "lucide-react";
import { ChatWidget } from "@/components/ChatWidget";
import { CarouselBanner } from "@/components/CarouselBanner";
import { useWishlist } from "@/hooks/useWishlist";

function Countdown({ endTime }: { endTime: string }) {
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
  return <span className="font-mono font-bold bg-black/20 text-white px-2 py-0.5 rounded text-sm">{timeLeft}</span>;
}

export default function WholesaleDashboard() {
  const { user, logout } = useAuth();
  const queryClient = useQueryClient();
  const { isLiked, toggle } = useWishlist();
  const [search, setSearch] = useState("");
  const [searchFocus, setSearchFocus] = useState(false);

  const { data: dashboard, isLoading } = useGetUserDashboard({ query: { queryKey: getGetUserDashboardQueryKey() } });
  const { data: productsData, isLoading: productsLoading } = useListProducts({ panel: "wholesale", limit: 50 });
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
    <div className="flex min-h-screen flex-col bg-gray-50 pb-20">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-primary text-primary-foreground shadow-md">
        <div className="flex items-center justify-between px-4 h-14">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary-foreground/60">WHOLESALE</p>
            <h1 className="font-serif text-base font-bold leading-tight">VR Camphor</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/wholesale/cart">
              <button className="relative p-2 text-primary-foreground/80 hover:text-primary-foreground">
                <ShoppingCart className="h-5 w-5" />
              </button>
            </Link>
            <Link href="/wholesale/wishlist">
              <button className="relative p-2 text-primary-foreground/80 hover:text-primary-foreground">
                <Heart className="h-5 w-5" />
              </button>
            </Link>
          </div>
        </div>
        {/* Search bar */}
        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 bg-white/90 rounded-xl px-3 py-2 text-foreground shadow-sm">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              type="text"
              placeholder="Search wholesale products..."
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setSearchFocus(true)}
              onBlur={() => setTimeout(() => setSearchFocus(false), 150)}
            />
          </div>
        </div>
      </header>

      <div className="px-4 py-4 space-y-5">
        {/* Carousel */}
        <CarouselBanner panel="wholesale" />

        {/* Flash Sale Strip */}
        {activeSale && (
          (activeSale as any).bannerImage ? (
            <div className="relative rounded-xl overflow-hidden">
              <img src={(activeSale as any).bannerImage} alt={activeSale.title} className="w-full object-cover max-h-36" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-transparent flex items-center justify-between px-4 gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-1">
                    <Zap className="h-3.5 w-3.5 text-amber-400 animate-pulse shrink-0" />
                    <span className="bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{activeSale.discountPercent}% OFF</span>
                  </div>
                  <p className="font-bold text-white text-sm leading-tight truncate">{activeSale.title}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Countdown endTime={activeSale.endTime} />
                  <Link href="/wholesale/products">
                    <Button size="sm" variant="secondary" className="text-orange-700 font-bold h-7 text-xs">Shop</Button>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-r from-red-500 to-orange-500 text-white rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Zap className="h-4 w-4 shrink-0 animate-pulse" />
                <div className="min-w-0">
                  <p className="font-bold text-sm leading-tight truncate">{activeSale.title}</p>
                  <p className="text-white/80 text-xs">{activeSale.discountPercent}% off</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Countdown endTime={activeSale.endTime} />
                <Link href="/wholesale/products">
                  <Button size="sm" variant="secondary" className="text-orange-700 font-bold h-7 text-xs">Shop</Button>
                </Link>
              </div>
            </div>
          )
        )}

        {/* Flash Sale Products */}
        {activeSale && (activeSale.productIds?.length ?? 0) > 0 && (() => {
          const saleProducts = (productsData?.products ?? []).filter((p: any) => activeSale.productIds?.includes(p.id));
          if (saleProducts.length === 0) return null;
          const mult = 1 - (activeSale.discountPercent ?? 0) / 100;
          return (
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Zap className="h-4 w-4 text-orange-500 shrink-0 animate-pulse" />
                <h3 className="font-bold text-sm text-orange-600 uppercase tracking-wide">Flash Sale Products</h3>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-none">
                {saleProducts.map((p: any) => {
                  const price = parseFloat(String(p.price));
                  const salePrice = Math.round(price * mult);
                  return (
                    <Link key={p.id} href={`/wholesale/products/${p.id}`} className="shrink-0 w-32">
                      <div className="rounded-xl border bg-white overflow-hidden shadow-sm relative hover:shadow-md transition-shadow">
                        <div className="absolute top-1 left-1 z-10 bg-orange-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                          <Zap className="h-2.5 w-2.5" />FLASH
                        </div>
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
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "Orders", value: dashboard?.totalOrders ?? 0, icon: ShoppingBag, color: "text-primary", bg: "bg-primary/10" },
            { label: "Pending", value: dashboard?.pendingOrders ?? 0, icon: Package, color: "text-orange-500", bg: "bg-orange-50" },
            { label: "Delivered", value: dashboard?.deliveredOrders ?? 0, icon: Tag, color: "text-green-600", bg: "bg-green-50" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} className="shadow-none">
              <CardContent className="pt-3 pb-3 text-center">
                <div className={`h-8 w-8 rounded-full ${bg} flex items-center justify-center mx-auto mb-1`}>
                  <Icon className={`h-4 w-4 ${color}`} />
                </div>
                {isLoading ? <Skeleton className="h-6 w-8 mx-auto" /> : <p className="text-lg font-bold">{value}</p>}
                <p className="text-[10px] text-muted-foreground">{label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Categories */}
        {categories && categories.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Categories</h3>
              <Link href="/wholesale/products" className="text-xs text-primary hover:underline">See all</Link>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-1 scrollbar-none">
              {categories.map((cat: any) => (
                <Link key={cat.id} href={`/wholesale/products?category=${cat.id}`} className="flex flex-col items-center gap-1.5 shrink-0">
                  <div className="h-14 w-14 rounded-full overflow-hidden bg-primary/10 border-2 border-primary/20">
                    {cat.imageUrl ? (
                      <img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-primary font-serif text-lg">{cat.name.charAt(0)}</div>
                    )}
                  </div>
                  <span className="text-[10px] font-medium text-center max-w-[56px] leading-tight">{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Wholesale Products */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm">{search ? `Results for "${search}"` : "Wholesale Catalog"}</h3>
            <Link href="/wholesale/products" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          {productsLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl border bg-card overflow-hidden">
                  <Skeleton className="aspect-square w-full" />
                  <div className="p-3 space-y-1"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
                </div>
              ))}
            </div>
          ) : !filteredProducts.length ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <Package className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>{search ? "No products match your search" : "No wholesale products available"}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredProducts.map((p: any) => {
                const price = parseFloat(String(p.price));
                const dp = p.discountPrice ? parseFloat(String(p.discountPrice)) : null;
                const pct = dp ? Math.round((1 - dp / price) * 100) : 0;
                const inStock = (p.stock ?? 0) > 0;
                const liked = isLiked(p.id);
                return (
                  <div key={p.id} className="rounded-xl border border-border bg-white overflow-hidden hover:shadow-md transition-shadow group relative">
                    <button
                      className="absolute top-2 right-2 z-10 bg-white/90 rounded-full p-1.5 shadow-sm"
                      onClick={() => toggle(p.id)}
                    >
                      <Heart className={`h-3.5 w-3.5 ${liked ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`} />
                    </button>
                    <Link href={`/wholesale/products/${p.id}`}>
                      <div className="relative aspect-square bg-muted overflow-hidden">
                        {p.images?.[0] ? (
                          <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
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
                    <div className="p-3">
                      <Link href={`/wholesale/products/${p.id}`}>
                        <h4 className="font-medium text-xs line-clamp-2 hover:text-primary leading-snug mb-1">{p.name}</h4>
                      </Link>
                      {p.rating && (
                        <div className="flex items-center gap-0.5 mb-1">
                          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-[10px] text-muted-foreground">{p.rating}</span>
                        </div>
                      )}
                      {p.wholesalePrice && (
                        <div className="flex items-center gap-1 mb-0.5">
                          <Tag className="h-2.5 w-2.5 text-primary shrink-0" />
                          <span className="text-[9px] font-bold text-primary uppercase tracking-wide">Wholesale</span>
                        </div>
                      )}
                      <div className="flex items-baseline gap-1 mb-2">
                        <span className="font-bold text-sm text-primary">₹{(p.wholesalePrice ? parseFloat(String(p.wholesalePrice)) : dp ?? price).toLocaleString()}</span>
                        {(p.wholesalePrice || dp) && <span className="text-[10px] text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
                      </div>
                      <Button size="sm" className="w-full h-7 text-xs" disabled={!inStock}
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

        {/* Recent Orders */}
        {(dashboard?.recentOrders?.length ?? 0) > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Recent Orders</h3>
              <Link href="/wholesale/orders" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            <div className="space-y-2">
              {dashboard?.recentOrders?.slice(0, 3).map((order) => (
                <Link key={order.id} href={`/wholesale/orders/${order.id}`}>
                  <div className="flex items-center justify-between p-3 bg-white border border-border rounded-xl hover:bg-muted/30">
                    <div>
                      <p className="font-medium text-sm">{order.orderNumber}</p>
                      <p className="text-xs text-muted-foreground">{new Date(order.createdAt ?? "").toLocaleDateString("en-IN")}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-sm text-primary">₹{Number(order.total).toLocaleString()}</p>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${order.status === "delivered" ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"}`}>
                        {order.status?.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t bg-white pb-safe md:hidden shadow-lg">
        <div className="flex h-16 items-center justify-around px-1">
          {[
            { href: "/wholesale/dashboard", label: "Home", icon: Home },
            { href: "/wholesale/products", label: "Products", icon: Package },
            { href: "/wholesale/wishlist", label: "Wishlist", icon: Heart },
            { href: "/wholesale/orders", label: "Orders", icon: ShoppingBag },
            { href: "/wholesale/cart", label: "Cart", icon: ShoppingCart },
          ].map(({ href, label, icon: Icon }) => {
            const isActive = window.location.pathname.includes(href) || (href === "/wholesale/dashboard" && window.location.pathname === "/wholesale/dashboard");
            return (
              <Link key={href} href={href} className={`relative flex flex-col items-center justify-center flex-1 h-full gap-0.5 ${isActive ? "text-primary" : "text-muted-foreground hover:text-primary"}`}>
                <Icon className={`h-5 w-5 ${isActive ? "fill-primary/20" : ""}`} />
                <span className="text-[9px] font-medium leading-none">{label}</span>
              </Link>
            );
          })}
        </div>
      </div>

      <ChatWidget />
    </div>
  );
}
