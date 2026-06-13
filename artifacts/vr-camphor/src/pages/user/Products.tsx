import { useState, useEffect } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { UserLayout } from "@/components/layout/UserLayout";
import { useListProducts, useListCategories, useListFlashSales, useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, ShoppingCart, Package, Zap } from "lucide-react";

function Countdown({ endTime }: { endTime: string }) {
  const [timeLeft, setTimeLeft] = useState("");
  useEffect(() => {
    function tick() {
      const diff = new Date(endTime).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft(""); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`);
    }
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);
  if (!timeLeft) return null;
  return <span className="font-mono font-bold bg-black/20 text-white px-2 py-0.5 rounded text-sm">{timeLeft}</span>;
}

export default function UserProducts() {
  const [location, setLocation] = useLocation();
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const categoryParam = params.get("category");
  const [search, setSearch] = useState(params.get("search") || "");
  const [categoryId, setCategoryId] = useState<number | undefined>(categoryParam ? parseInt(categoryParam, 10) : undefined);
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const { data, isLoading } = useListProducts({ panel: "user", search, categoryId, page, limit: 20 });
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

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
  }

  return (
    <UserLayout title="Products">
      <div className="space-y-5">
        {/* Flash Sale Banner */}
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
                <Countdown endTime={activeSale.endTime} />
              </div>
            </div>
          ) : (
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Zap className="h-4 w-4 shrink-0 animate-pulse" />
                <div className="min-w-0">
                  <p className="font-bold text-sm leading-tight">{activeSale.title}</p>
                  <p className="text-white/80 text-xs">{activeSale.discountPercent}% off selected items</p>
                </div>
              </div>
              <Countdown endTime={activeSale.endTime} />
            </div>
          )
        )}

        {/* Search Bar */}
        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 pr-4"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        {/* Category Pills */}
        {categories && categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => { setCategoryId(undefined); setPage(1); }}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${!categoryId ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80 text-muted-foreground"}`}
            >All</button>
            {categories.map((c) => (
              <button key={c.id}
                onClick={() => { setCategoryId(c.id); setPage(1); }}
                className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${categoryId === c.id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80 text-muted-foreground"}`}
              >{c.name}</button>
            ))}
          </div>
        )}

        {/* Products Grid */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl border bg-card overflow-hidden">
                <Skeleton className="aspect-square w-full" />
                <div className="p-3 space-y-2"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>
              </div>
            ))}
          </div>
        ) : !data?.products?.length ? (
          <div className="text-center py-16 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>No products found</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {data.products.map((p) => {
              const price = parseFloat(String(p.price));
              const dp = p.discountPrice ? parseFloat(String(p.discountPrice)) : null;
              const inStock = (p.stock ?? 0) > 0;
              const pct = dp ? Math.round((1 - dp / price) * 100) : 0;
              return (
                <div key={p.id} className="rounded-xl border border-border bg-card overflow-hidden hover:shadow-md transition-shadow group">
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
                      {!inStock && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <span className="bg-black/70 text-white text-xs font-bold px-2 py-1 rounded">OUT OF STOCK</span>
                        </div>
                      )}
                    </div>
                  </Link>
                  <div className="p-3">
                    <Link href={`/user/products/${p.id}`}>
                      <h4 className="font-medium text-xs line-clamp-2 hover:text-primary transition-colors leading-snug mb-1">{p.name}</h4>
                    </Link>
                    <div className="flex items-baseline gap-1 mb-2">
                      <span className="font-bold text-sm text-primary">₹{(dp ?? price).toLocaleString()}</span>
                      {dp && <span className="text-[10px] text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
                    </div>
                    <Button size="sm" className="w-full h-8 text-xs" disabled={!inStock} onClick={() => inStock && addToCart({ data: { productId: p.id, quantity: 1 } })}>
                      <ShoppingCart className="h-3 w-3 mr-1" />{inStock ? "Add to Cart" : "Out of Stock"}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        <div className="flex justify-between items-center text-sm text-muted-foreground">
          <span>{data?.total ?? 0} products</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={!data || page * 20 >= (data.total ?? 0)} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      </div>
    </UserLayout>
  );
}
