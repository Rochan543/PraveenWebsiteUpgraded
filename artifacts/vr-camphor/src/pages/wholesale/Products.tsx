import { useState } from "react";
import { Link } from "wouter";
import { WholesaleLayout } from "@/components/layout/WholesaleLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useListProducts, useListCategories, useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Search, ShoppingCart, Package, Star, Tag } from "lucide-react";

export default function WholesaleProducts() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useListProducts({ panel: "wholesale", search, categoryId, page, limit: 20 });
  const { data: categories } = useListCategories();

  const { mutate: addToCart, isPending: addingToCart } = useAddCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Added to cart!" });
      },
      onError: () => toast({ title: "Error adding to cart", variant: "destructive" }),
    },
  });

  return (
    <WholesaleLayout title="Wholesale Catalog">
      <div className="space-y-5">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9 pr-4"
            placeholder="Search wholesale products..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>

        {/* Category Filter - horizontal scroll */}
        {categories && categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => { setCategoryId(undefined); setPage(1); }}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-medium transition-colors ${!categoryId ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/80 text-muted-foreground"}`}
            >All</button>
            {categories.map((c) => (
              <button
                key={c.id}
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
              <div key={i} className="rounded-xl border bg-card overflow-hidden animate-pulse">
                <div className="aspect-square bg-muted" />
                <div className="p-3 space-y-2">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-4 bg-muted rounded w-1/2" />
                </div>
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
            {data.products.map((p: any) => {
              const price = parseFloat(String(p.price));
              const discountPrice = p.discountPrice ? parseFloat(String(p.discountPrice)) : null;
              const wholesalePrice = p.wholesalePrice ? parseFloat(String(p.wholesalePrice)) : null;
              const displayPrice = wholesalePrice ?? discountPrice ?? price;
              const inStock = (p.stock ?? 0) > 0;
              const discountPct = discountPrice ? Math.round((1 - discountPrice / price) * 100) : 0;

              return (
                <div key={p.id} className="rounded-xl border border-border bg-card overflow-hidden hover:shadow-md transition-shadow group relative">
                  <Link href={`/wholesale/products/${p.id}`}>
                    <div className="relative aspect-square bg-muted overflow-hidden">
                      {p.images?.[0] ? (
                        <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-primary/5">
                          <Package className="h-8 w-8 text-primary/20" />
                        </div>
                      )}
                      <div className="absolute top-2 left-2 flex flex-col gap-1">
                        <span className="bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide">Wholesale</span>
                        {discountPct > 0 && (
                          <span className="bg-green-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">{discountPct}% OFF</span>
                        )}
                      </div>
                      {!inStock && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <span className="bg-black/70 text-white text-xs font-bold px-3 py-1 rounded">OUT OF STOCK</span>
                        </div>
                      )}
                    </div>
                  </Link>
                  <div className="p-3">
                    <Link href={`/wholesale/products/${p.id}`}>
                      <h3 className="font-medium text-xs line-clamp-2 hover:text-primary transition-colors leading-snug mb-1.5">{p.name}</h3>
                    </Link>
                    {p.rating && (
                      <div className="flex items-center gap-0.5 mb-1">
                        <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                        <span className="text-[10px] text-muted-foreground">{p.rating}</span>
                      </div>
                    )}
                    <div className="flex items-baseline gap-1.5 mb-1">
                      <span className="font-bold text-sm text-primary">₹{displayPrice.toLocaleString()}</span>
                      {(wholesalePrice || discountPrice) && <span className="text-[10px] text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
                    </div>
                    {wholesalePrice && (
                      <div className="flex items-center gap-1 mb-1">
                        <Tag className="h-2.5 w-2.5 text-primary shrink-0" />
                        <span className="text-[9px] font-medium text-primary">Wholesale Price</span>
                      </div>
                    )}
                    <p className="text-[10px] text-muted-foreground">{inStock ? `${p.stock} in stock` : "Out of stock"}</p>
                    <Button
                      size="sm"
                      className="w-full mt-2 h-8 text-xs"
                      disabled={!inStock || addingToCart}
                      onClick={() => addToCart({ data: { productId: p.id, quantity: 1 } })}
                    >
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
    </WholesaleLayout>
  );
}
