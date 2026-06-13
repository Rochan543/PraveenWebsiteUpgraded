import { useState } from "react";
import { useParams } from "wouter";
import { UserLayout } from "@/components/layout/UserLayout";
import { useGetProduct, getGetProductQueryKey, useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Package, ArrowLeft, Star, CheckCircle, Heart } from "lucide-react";
import { Link } from "wouter";
import { ProductGallery } from "@/components/ProductGallery";
import { ShareMenu } from "@/components/ShareMenu";
import { useWishlist } from "@/hooks/useWishlist";
import { ProductReviews } from "@/pages/user/Reviews";

export default function UserProductDetail() {
  const { id } = useParams<{ id: string }>();
  const productId = id ? parseInt(id, 10) : 0;
  const queryClient = useQueryClient();
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  const { isLiked, toggle } = useWishlist();
  const liked = isLiked(productId);

  const { data: product, isLoading } = useGetProduct(productId, {
    query: { queryKey: getGetProductQueryKey(productId), enabled: !!productId },
  });

  const { mutate: addToCart, isPending: addingToCart } = useAddCartItem({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({ title: "Added to cart!", description: `${product?.name} added to your cart.` });
      },
      onError: () => toast({ title: "Error adding to cart", variant: "destructive" }),
    },
  });

  if (isLoading) {
    return (
      <UserLayout title="Product">
        <div className="space-y-4">
          <Skeleton className="aspect-square w-full rounded-xl max-w-sm" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/4" />
        </div>
      </UserLayout>
    );
  }

  if (!product) {
    return (
      <UserLayout title="Product Not Found">
        <div className="text-center py-16">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h2 className="text-xl font-bold mb-2">Product not found</h2>
          <Link href="/user/products"><Button variant="outline"><ArrowLeft className="h-4 w-4 mr-2" />Back to Products</Button></Link>
        </div>
      </UserLayout>
    );
  }

  const selectedVariant = selectedVariantId ? product.variants?.find(v => v.id === selectedVariantId) : null;
  const price = selectedVariant ? parseFloat(String(selectedVariant.price)) : parseFloat(String(product.price));
  const discountPrice = selectedVariant?.discountPrice != null ? parseFloat(String(selectedVariant.discountPrice)) : product.discountPrice != null ? parseFloat(String(product.discountPrice)) : null;
  const inStock = selectedVariant ? (selectedVariant.stock ?? 0) > 0 : (product.stock ?? 0) > 0;
  const images = selectedVariant?.images?.length ? selectedVariant.images : (product.images ?? []);
  const discountPct = discountPrice ? Math.round((1 - discountPrice / price) * 100) : 0;

  return (
    <UserLayout title="Product Details">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link href="/user/products">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4 mr-1" />Back
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <button
              className={`h-9 w-9 rounded-full border-2 flex items-center justify-center transition-colors ${liked ? "border-rose-400 bg-rose-50" : "border-border hover:border-rose-400"}`}
              onClick={() => toggle(productId)}
            >
              <Heart className={`h-4 w-4 ${liked ? "fill-rose-500 text-rose-500" : "text-muted-foreground"}`} />
            </button>
            <ShareMenu title={product.name} />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Gallery */}
          <ProductGallery images={images} productName={product.name} />

          {/* Info */}
          <div className="space-y-5">
            <div>
              {product.categoryName && <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{product.categoryName}</p>}
              <h1 className="text-2xl font-bold leading-snug">{product.name}</h1>
              {product.rating && (
                <div className="flex items-center gap-1 mt-2">
                  {Array.from({length: 5}).map((_, i) => (
                    <Star key={i} className={`h-4 w-4 ${i < Math.floor(Number(product.rating)) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`} />
                  ))}
                  <span className="text-sm text-muted-foreground ml-1">{product.rating}</span>
                </div>
              )}
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary">₹{(discountPrice ?? price).toLocaleString()}</span>
              {discountPrice && <span className="text-lg text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
              {discountPct > 0 && <span className="bg-green-100 text-green-700 text-sm font-bold px-2 py-0.5 rounded">{discountPct}% OFF</span>}
            </div>

            {/* Variants / Color Swatches */}
            {product.variants && product.variants.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">
                  Color / Variant
                  {selectedVariant && <span className="text-muted-foreground font-normal ml-2">— {selectedVariant.color}{selectedVariant.size ? ` / ${selectedVariant.size}` : ""}</span>}
                </p>
                <div className="flex flex-wrap gap-3">
                  {product.variants.map((v: any) => {
                    const isSelected = selectedVariantId === v.id;
                    const hasHex = v.colorCode && /^#[0-9A-Fa-f]{3,6}$/.test(v.colorCode);
                    return (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVariantId(v.id)}
                        title={`${v.color}${v.size ? ` / ${v.size}` : ""}${v.sku ? ` (${v.sku})` : ""}`}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border-2 text-sm font-medium transition-all ${isSelected ? "border-primary bg-primary/5 text-primary shadow-sm" : "border-border hover:border-primary/50"}`}
                      >
                        {hasHex && (
                          <span
                            className={`w-4 h-4 rounded-full border shrink-0 ${isSelected ? "border-primary/50" : "border-border"}`}
                            style={{ backgroundColor: v.colorCode }}
                          />
                        )}
                        {v.color}{v.size ? ` / ${v.size}` : ""}
                      </button>
                    );
                  })}
                </div>
                {selectedVariant && (
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span>Stock: <span className={`font-medium ${(selectedVariant.stock ?? 0) > 0 ? "text-green-600" : "text-red-500"}`}>{(selectedVariant.stock ?? 0) > 0 ? `${selectedVariant.stock} available` : "Out of stock"}</span></span>
                    {(selectedVariant as any).sku && <span>SKU: <span className="font-mono font-medium text-foreground">{(selectedVariant as any).sku}</span></span>}
                  </div>
                )}
              </div>
            )}

            {/* Quantity */}
            <div>
              <p className="text-sm font-medium mb-2">Quantity</p>
              <div className="flex items-center gap-2">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="h-9 w-9 rounded-lg border border-border flex items-center justify-center hover:bg-muted font-bold text-lg">−</button>
                <span className="h-9 w-12 rounded-lg border border-border flex items-center justify-center font-medium">{quantity}</span>
                <button onClick={() => setQuantity(q => q + 1)} className="h-9 w-9 rounded-lg border border-border flex items-center justify-center hover:bg-muted font-bold text-lg">+</button>
              </div>
            </div>

            {/* Stock */}
            <div className="flex items-center gap-2">
              {inStock ? (
                <><CheckCircle className="h-4 w-4 text-green-600" /><span className="text-sm text-green-600 font-medium">In Stock</span></>
              ) : (
                <><Package className="h-4 w-4 text-red-500" /><span className="text-sm text-red-500 font-medium">Out of Stock</span></>
              )}
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-lg px-3 py-2 text-sm text-orange-800">
              <span className="font-semibold">Cash on Delivery</span> — Pay when your order arrives.
            </div>

            <div className="flex gap-3">
              <Button
                className="flex-1"
                size="lg"
                disabled={!inStock || addingToCart}
                onClick={() => addToCart({ data: { productId: product.id, variantId: selectedVariantId ?? undefined, quantity } })}
              >
                <ShoppingCart className="h-5 w-5 mr-2" />{addingToCart ? "Adding..." : inStock ? "Add to Cart" : "Out of Stock"}
              </Button>
              <Link href="/user/cart">
                <Button variant="outline" size="lg">Cart</Button>
              </Link>
            </div>

            {product.description && (
              <div className="border-t pt-4">
                <h3 className="font-medium mb-2 text-sm">Description</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Reviews */}
        <div className="border-t pt-6">
          <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
            <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
            Customer Reviews
          </h2>
          <ProductReviews productId={productId} showAddReview />
        </div>
      </div>
    </UserLayout>
  );
}
