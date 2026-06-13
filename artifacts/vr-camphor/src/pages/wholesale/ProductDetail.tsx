import { useState } from "react";
import { useParams } from "wouter";
import { WholesaleLayout } from "@/components/layout/WholesaleLayout";
import { useGetProduct, getGetProductQueryKey, useAddCartItem, getGetCartQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Package, ArrowLeft, CheckCircle, Heart, Tag } from "lucide-react";
import { Link } from "wouter";
import { ProductGallery } from "@/components/ProductGallery";
import { ShareMenu } from "@/components/ShareMenu";
import { useWishlist } from "@/hooks/useWishlist";
import { ProductReviews } from "@/pages/user/Reviews";

export default function WholesaleProductDetail() {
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
        toast({ title: "Added to cart!" });
      },
      onError: () => toast({ title: "Error adding to cart", variant: "destructive" }),
    },
  });

  if (isLoading) {
    return (
      <WholesaleLayout title="Product">
        <div className="space-y-4"><Skeleton className="aspect-square w-full rounded-xl max-w-sm" /><Skeleton className="h-8 w-3/4" /></div>
      </WholesaleLayout>
    );
  }

  if (!product) {
    return (
      <WholesaleLayout title="Product Not Found">
        <div className="text-center py-16">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <h2 className="text-xl font-bold mb-2">Product not found</h2>
          <Link href="/wholesale/products"><Button variant="outline"><ArrowLeft className="h-4 w-4 mr-2" />Back</Button></Link>
        </div>
      </WholesaleLayout>
    );
  }

  const selectedVariant = selectedVariantId ? product.variants?.find(v => v.id === selectedVariantId) : null;
  const price = selectedVariant ? parseFloat(String(selectedVariant.price)) : parseFloat(String(product.price));
  const discountPrice = selectedVariant?.discountPrice != null ? parseFloat(String(selectedVariant.discountPrice)) : product.discountPrice != null ? parseFloat(String(product.discountPrice)) : null;
  const inStock = selectedVariant ? (selectedVariant.stock ?? 0) > 0 : (product.stock ?? 0) > 0;
  const images = selectedVariant?.images?.length ? selectedVariant.images : (product.images ?? []);
  const discountPct = discountPrice ? Math.round((1 - discountPrice / price) * 100) : 0;

  return (
    <WholesaleLayout title="Product Details">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/wholesale/products">
            <Button variant="ghost" size="sm" className="text-muted-foreground"><ArrowLeft className="h-4 w-4 mr-1" />Back to Catalog</Button>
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
              <div className="flex items-center gap-2 mb-1">
                {product.categoryName && <span className="text-xs text-muted-foreground uppercase tracking-wider">{product.categoryName}</span>}
                <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded font-bold uppercase tracking-wider">Wholesale</span>
              </div>
              <h1 className="text-2xl font-bold leading-snug">{product.name}</h1>
            </div>

            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary">₹{(discountPrice ?? price).toLocaleString()}</span>
              {discountPrice && <span className="text-lg text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
              {discountPct > 0 && <span className="bg-green-100 text-green-700 text-sm font-bold px-2 py-0.5 rounded">{discountPct}% OFF</span>}
            </div>

            {/* Bulk pricing info */}
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <Tag className="h-4 w-4 text-primary" />
                <p className="text-sm font-semibold text-primary">Wholesale Pricing</p>
              </div>
              <p className="text-xs text-muted-foreground">Exclusive wholesale rates for bulk orders. Contact us for MOQ pricing.</p>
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
                    {(selectedVariant as any).wholesalePrice && <span>Wholesale: <span className="font-medium text-primary">₹{parseFloat(String((selectedVariant as any).wholesalePrice)).toLocaleString()}</span></span>}
                  </div>
                )}
              </div>
            )}

            {/* Quantity */}
            <div>
              <p className="text-sm font-medium mb-2">Quantity</p>
              <div className="flex items-center gap-2">
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} className="h-9 w-9 rounded-lg border border-border flex items-center justify-center hover:bg-muted font-bold text-lg">−</button>
                <span className="h-9 w-16 rounded-lg border border-border flex items-center justify-center font-medium">{quantity}</span>
                <button onClick={() => setQuantity(q => q + 1)} className="h-9 w-9 rounded-lg border border-border flex items-center justify-center hover:bg-muted font-bold text-lg">+</button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {inStock ? (
                <><CheckCircle className="h-4 w-4 text-green-600" /><span className="text-sm text-green-600 font-medium">In Stock</span></>
              ) : (
                <><Package className="h-4 w-4 text-red-500" /><span className="text-sm text-red-500 font-medium">Out of Stock</span></>
              )}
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
          <h2 className="font-bold text-lg mb-4">Customer Reviews</h2>
          <ProductReviews productId={productId} showAddReview />
        </div>
      </div>
    </WholesaleLayout>
  );
}
