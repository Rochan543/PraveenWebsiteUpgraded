import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { useGetProduct, getGetProductQueryKey, useAddCartItem, getGetCartQueryKey, useListProducts } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Minus, Plus, ShoppingCart, Loader2, Star } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";
import { ProductReviews } from "@/pages/user/Reviews";

export default function ProductDetail() {
  const [, params] = useRoute("/products/:id");
  const [, setLocation] = useLocation();
  const id = params?.id ? parseInt(params.id, 10) : 0;
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  
  const { data: product, isLoading } = useGetProduct(id, {
    query: {
      enabled: !!id,
      queryKey: getGetProductQueryKey(id),
      staleTime: 60000,
    }
  });

  const { data: productsData } = useListProducts({ category: product?.categoryId?.toString() }, {
    query: { enabled: !!product?.categoryId, staleTime: 120000 }
  });

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<number | null>(null);
  const [quantity, setQuantity] = useState(1);
  
  const addCartItem = useAddCartItem();

  useEffect(() => {
    if (product?.images?.[0]) {
      setSelectedImage(product.images[0]);
    }
    if (product?.variants && product.variants.length > 0) {
      setSelectedVariant(product.variants[0].id);
    }
  }, [product]);

  const currentVariant = product?.variants?.find(v => v.id === selectedVariant);

  // When variant changes, update selected image if variant has images
  useEffect(() => {
    if (currentVariant?.images && currentVariant.images.length > 0) {
      setSelectedImage(currentVariant.images[0]);
    } else if (product?.images?.[0]) {
      setSelectedImage(product.images[0]);
    }
  }, [selectedVariant, currentVariant, product]);

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast({
        title: "Please login",
        description: "You need to be logged in to add items to your cart",
        action: <Button variant="outline" size="sm" onClick={() => setLocation("/login")}>Login</Button>
      });
      return;
    }

    addCartItem.mutate({
      data: {
        productId: id,
        variantId: selectedVariant || undefined,
        quantity
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
        toast({
          title: "Added to cart",
          description: `${quantity} x ${product?.name} added to your cart.`
        });
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Error",
          description: err.message || "Could not add item to cart"
        });
      }
    });
  };

  const price = currentVariant ? parseFloat(String(currentVariant.price)) : parseFloat(String(product?.price ?? 0));
  const discountPrice = currentVariant?.discountPrice ? parseFloat(String(currentVariant.discountPrice)) : (product?.discountPrice ? parseFloat(String(product.discountPrice)) : null);
  const stock = currentVariant ? currentVariant.stock : (product?.stock || 0);

  // Recommended: same category, exclude current product
  const recommended = (productsData?.products ?? [])
    .filter((p: any) => p.id !== id)
    .slice(0, 4);

  // All gallery images: product base + variant images
  const allImages = [
    ...(product?.images ?? []),
    ...(currentVariant?.images ?? []).filter((img: string) => !(product?.images ?? []).includes(img)),
  ];

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
            <div className="space-y-4">
              <Skeleton className="aspect-square w-full rounded-xl" />
              <div className="flex gap-4">
                <Skeleton className="h-20 w-20 rounded-md" />
                <Skeleton className="h-20 w-20 rounded-md" />
                <Skeleton className="h-20 w-20 rounded-md" />
              </div>
            </div>
            <div className="space-y-6">
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        ) : !product ? (
          <div className="text-center py-20">
            <h2 className="text-2xl font-serif text-primary">Product Not Found</h2>
            <Button className="mt-4" onClick={() => setLocation("/products")}>Back to Products</Button>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
              {/* Images */}
              <div className="space-y-4">
                <div className="aspect-square w-full rounded-2xl overflow-hidden bg-muted border border-border">
                  {selectedImage ? (
                    <img src={selectedImage} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <img src="/images/product-camphor.png" alt={product.name} className="h-full w-full object-cover" />
                  )}
                </div>
                
                {allImages.length > 1 && (
                  <div className="flex gap-4 overflow-x-auto pb-2">
                    {allImages.map((img, i) => (
                      <button
                        key={i}
                        onClick={() => setSelectedImage(img)}
                        className={`h-20 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition-colors ${
                          selectedImage === img ? 'border-primary' : 'border-transparent hover:border-primary/50'
                        }`}
                      >
                        <img src={img} alt={`${product.name} ${i}`} className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex flex-col">
                {product.categoryName && (
                  <span className="text-sm font-medium uppercase text-muted-foreground mb-2 tracking-wider">
                    {product.categoryName}
                  </span>
                )}
                <h1 className="font-serif text-3xl md:text-4xl font-bold text-foreground mb-4">
                  {product.name}
                </h1>
                
                <div className="flex items-baseline gap-4 mb-6">
                  <span className="font-bold text-3xl text-primary">
                    ₹{(discountPrice ?? price).toLocaleString()}
                  </span>
                  {discountPrice && (
                    <span className="text-xl text-muted-foreground line-through">
                      ₹{price.toLocaleString()}
                    </span>
                  )}
                  {discountPrice && (
                    <span className="bg-green-100 text-green-700 text-sm font-bold px-2 py-0.5 rounded">
                      {Math.round((1 - discountPrice / price) * 100)}% off
                    </span>
                  )}
                  {product.onSale && !discountPrice && (
                    <span className="ml-2 bg-destructive/10 text-destructive text-sm font-bold px-2 py-1 rounded">
                      ON SALE
                    </span>
                  )}
                </div>

                {product.description && (
                  <div className="prose prose-sm md:prose-base text-muted-foreground mb-8">
                    <p>{product.description}</p>
                  </div>
                )}

                {/* Variants */}
                {product.variants && product.variants.length > 0 && (
                  <div className="mb-8">
                    <h3 className="font-medium text-foreground mb-3">
                      Available Options
                      {currentVariant?.color && (
                        <span className="ml-2 text-muted-foreground font-normal text-sm">— {currentVariant.color}{currentVariant.size ? ` / ${currentVariant.size}` : ""}</span>
                      )}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((variant) => {
                        const hasColor = !!(variant as any).colorCode;
                        return (
                          <button
                            key={variant.id}
                            onClick={() => setSelectedVariant(variant.id)}
                            className={`transition-all ${hasColor
                              ? `h-9 w-9 rounded-full border-2 shadow-sm ${selectedVariant === variant.id ? 'ring-2 ring-offset-2 ring-primary border-primary scale-110' : 'border-white hover:scale-105'}`
                              : `px-4 py-2 border rounded-md text-sm ${selectedVariant === variant.id ? 'border-primary bg-primary/5 text-primary font-medium' : 'border-border text-muted-foreground hover:border-primary/30'}`
                            }`}
                            style={hasColor ? { backgroundColor: (variant as any).colorCode } : undefined}
                            title={`${variant.color}${variant.size ? ` - ${variant.size}` : ""}`}
                          >
                            {!hasColor && `${variant.color}${variant.size ? ` - ${variant.size}` : ""}`}
                          </button>
                        );
                      })}
                    </div>
                    {currentVariant && (
                      <p className="text-xs text-muted-foreground mt-2">
                        {currentVariant.stock > 0 ? `${currentVariant.stock} in stock` : "Out of stock"}{currentVariant.sku ? ` · SKU: ${currentVariant.sku}` : ""}
                      </p>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="mt-auto pt-6 border-t border-border">
                  {stock > 0 ? (
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex items-center border border-input rounded-md h-12 w-32 shrink-0">
                        <button 
                          className="flex-1 flex justify-center items-center text-muted-foreground hover:text-primary transition-colors"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="w-10 text-center font-medium">{quantity}</span>
                        <button 
                          className="flex-1 flex justify-center items-center text-muted-foreground hover:text-primary transition-colors"
                          onClick={() => setQuantity(Math.min(stock, quantity + 1))}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      
                      <Button 
                        className="flex-1 h-12 text-lg bg-primary hover:bg-primary/90" 
                        onClick={handleAddToCart}
                        disabled={addCartItem.isPending}
                      >
                        {addCartItem.isPending ? (
                          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        ) : (
                          <ShoppingCart className="mr-2 h-5 w-5" />
                        )}
                        Add to Cart
                      </Button>
                    </div>
                  ) : (
                    <div className="bg-muted p-4 rounded-md text-center">
                      <p className="text-muted-foreground font-medium">Currently out of stock</p>
                    </div>
                  )}
                  
                  {stock > 0 && stock <= 5 && (
                    <p className="text-destructive text-sm mt-3 font-medium">Only {stock} items left in stock!</p>
                  )}
                </div>
                
                <div className="mt-8 bg-muted/50 p-4 rounded-lg border border-border">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground mb-2">
                    <div className="h-2 w-2 rounded-full bg-green-500"></div>
                    <span>100% Authentic Traditional Products</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <div className="h-2 w-2 rounded-full bg-green-500"></div>
                    <span>Secure Payments</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Reviews */}
            <div className="mt-12 border-t border-border pt-10">
              <h2 className="text-2xl font-serif font-bold mb-6">Customer Reviews</h2>
              <ProductReviews productId={id} showAddReview={true} />
            </div>

            {/* Recommended Products */}
            {recommended.length > 0 && (
              <div className="mt-12 border-t border-border pt-10">
                <h2 className="text-2xl font-serif font-bold mb-6">You May Also Like</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {recommended.map((p: any) => {
                    const price = parseFloat(String(p.price));
                    const disc = p.discountPrice ? parseFloat(String(p.discountPrice)) : null;
                    return (
                      <Link href={`/products/${p.id}`} key={p.id}>
                        <div className="group rounded-xl border border-border bg-card hover:shadow-md overflow-hidden transition-all">
                          <div className="aspect-square overflow-hidden bg-muted">
                            {p.images?.[0] ? (
                              <img src={p.images[0]} alt={p.name} className="h-full w-full object-cover group-hover:scale-105 transition-transform" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center bg-muted">
                                <Star className="h-8 w-8 text-muted-foreground/20" />
                              </div>
                            )}
                          </div>
                          <div className="p-3">
                            <p className="text-sm font-medium line-clamp-2 leading-tight mb-1">{p.name}</p>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-primary text-sm">₹{(disc ?? price).toLocaleString()}</span>
                              {disc && <span className="text-xs text-muted-foreground line-through">₹{price.toLocaleString()}</span>}
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </PublicLayout>
  );
}
