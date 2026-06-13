import { useState, useEffect } from "react";
import { Link } from "wouter";
import { SplashScreen } from "@/components/SplashScreen";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { useListProducts, useListCategories, useListFlashSales } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Zap, X, Clock, Star, ShieldCheck, Truck, RefreshCcw, Quote } from "lucide-react";

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

function FlashBanner({ sale }: { sale: { title: string; discountPercent: number; endTime: string } }) {
  const [timeLeft, setTimeLeft] = useState("");

  useEffect(() => {
    function update() {
      const diff = new Date(sale.endTime).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft("Ended"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    }
    update();
    const t = setInterval(update, 1000);
    return () => clearInterval(t);
  }, [sale.endTime]);

  if (timeLeft === "Ended") return null;

  return (
    <div className="bg-gradient-to-r from-amber-500 to-orange-500 text-white py-3 px-4">
      <div className="container mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Zap className="h-5 w-5 shrink-0 animate-pulse" />
          <div className="min-w-0">
            <span className="font-bold text-sm sm:text-base">{sale.title}</span>
            <span className="ml-2 text-sm font-medium opacity-90">— {sale.discountPercent}% OFF!</span>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Clock className="h-4 w-4 opacity-80" />
          <span className="font-mono font-bold text-sm bg-black/20 px-2 py-1 rounded">{timeLeft}</span>
        </div>
        <Link href="/products">
          <Button size="sm" variant="secondary" className="text-orange-700 font-bold shrink-0 hidden sm:flex">
            Shop Now
          </Button>
        </Link>
      </div>
    </div>
  );
}

function SalePopup({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-br from-primary to-primary/80 p-6 text-primary-foreground text-center relative">
          <button
            onClick={onClose}
            className="absolute top-3 right-3 text-primary-foreground/70 hover:text-primary-foreground"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="text-4xl mb-2">🌸</div>
          <h2 className="text-2xl font-bold font-serif">Special Welcome Offer!</h2>
          <p className="mt-2 text-primary-foreground/90">Free delivery on your first order</p>
        </div>
        <div className="p-6 text-center space-y-4">
          <p className="text-muted-foreground text-sm">
            Explore our premium collection of handcrafted camphor garlands and traditional wedding ornaments.
          </p>
          <div className="flex gap-2">
            <Link href="/products" className="flex-1">
              <Button className="w-full" onClick={onClose}>Shop Now</Button>
            </Link>
            <Button variant="outline" onClick={onClose} className="flex-1">Maybe Later</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [showSplash, setShowSplash] = useState(true);
  const [showPopup, setShowPopup] = useState(false);
  const [saleTimeLeft, setSaleTimeLeft] = useState("");

  const { data: productsData } = useListProducts({ limit: 50, panel: "showcase" });
  const { data: categoriesData } = useListCategories();
  const { data: flashSales } = useListFlashSales();
  const { data: testimonials } = useQuery<any[]>({
    queryKey: ["testimonials"],
    queryFn: async () => {
      const r = await fetch(`${BASE()}/api/testimonials`);
      if (!r.ok) return [];
      return r.json();
    },
    staleTime: 300000,
  });

  const activeSale = Array.isArray(flashSales) ? flashSales.find((s) => {
    const now = Date.now();
    return s.isActive && new Date(s.startTime).getTime() <= now && new Date(s.endTime).getTime() > now;
  }) : undefined;

useEffect(() => {
  if (!showSplash) {
    const t = setTimeout(() => setShowPopup(true), 2000);
    return () => clearTimeout(t);
  }
  return undefined;
}, [showSplash]);

useEffect(() => {
  if (!activeSale) return;

  function updateTimer() {
    const diff =
      new Date(activeSale?.endTime ?? "").getTime() - Date.now();

    if (diff <= 0) {
      setSaleTimeLeft("Ended");
      return;
    }

    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);

    setSaleTimeLeft(
      `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    );
  }

  updateTimer();

  const interval = setInterval(updateTimer, 1000);

  return () => clearInterval(interval);
}, [activeSale]);

if (showSplash) {
  return <SplashScreen onComplete={() => setShowSplash(false)} />;
}
  

  return (
    <PublicLayout>
      {showPopup && <SalePopup onClose={() => setShowPopup(false)} />}

      {/* {activeSale && <FlashBanner sale={activeSale} />} */}

      {/* Hero Section */}
      <section className="relative w-full overflow-hidden bg-primary pb-10 pt-16 md:py-24">
        <div className="absolute inset-0 z-0">
          <img
            src="/images/hero-banner.png"
            alt="Traditional Indian Wedding Camphor Garland"
            className="h-full w-full object-cover opacity-40 mix-blend-overlay"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 to-primary/40" />
        </div>

        <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl text-left">
            <h1 className="font-serif text-4xl font-bold tracking-tight text-primary-foreground sm:text-5xl lg:text-6xl drop-shadow-md">
              Auspicious Beginnings <br/>
              <span className="text-accent">Crafted with Devotion</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-primary-foreground/90 font-medium">
              Discover our premium collection of handcrafted camphor garlands, marriage ornaments, and traditional pooja items. Delivered fresh and pure.
            </p>
            <div className="mt-10 flex items-center gap-x-4 flex-wrap gap-y-3">
              <Link href="/products">
                <Button size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90 font-bold px-8 shadow-lg shadow-accent/20">
                  Shop Now
                </Button>
              </Link>
              <Link href="/categories">
                <Button variant="outline" size="lg" className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground hover:text-primary font-medium">
                  View Collections
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="py-6 bg-background border-b">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            {[
              { icon: ShieldCheck, text: "100% Authentic" },
              { icon: Truck, text: "Free Delivery" },
              { icon: Star, text: "Premium Quality" },
              { icon: RefreshCcw, text: "Easy Returns" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex flex-col items-center gap-2">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <p className="text-xs font-medium text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="py-12 bg-muted/50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-foreground">Shop by Category</h2>
            <Link href="/categories" className="text-primary font-medium hover:underline text-sm">View All →</Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 md:gap-4">
            {categoriesData?.map((cat) => (
              <Link key={cat.id} href={`/products?category=${cat.id}`} className="group relative overflow-hidden rounded-xl bg-card shadow-sm transition-all hover:shadow-md border border-border/50">
                <div className="h-36 sm:h-40 md:h-44 bg-muted overflow-hidden">
                  {cat.imageUrl ? (
                    <img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-primary/5 text-primary">
                      <span className="font-serif text-3xl">{cat.name.charAt(0)}</span>
                    </div>
                  )}
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-2.5">
                  <h3 className="font-semibold text-white text-xs sm:text-sm md:text-base line-clamp-1">
  {cat.name}
</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Flash Sale Section */}
      {activeSale && (
        <section className="border-y border-orange-200 overflow-hidden">
          {(activeSale as any).bannerImage ? (
            <div className="relative">
              <img
                src={(activeSale as any).bannerImage}
                alt={activeSale.title}
                className="w-full object-cover max-h-64"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent flex items-center">
                <div className="container mx-auto px-4 flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="h-5 w-5 text-amber-400 animate-pulse" />
                      <span className="bg-orange-500 text-white text-sm font-bold px-3 py-1 rounded-full">{activeSale.discountPercent}% OFF</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-serif font-bold text-white drop-shadow">{activeSale.title}</h2>
                  </div>
                  <div className="flex items-center gap-2 bg-black/40 border border-white/20 px-4 py-2 rounded-full">
                    <Clock className="h-4 w-4 text-amber-400" />
                    <span className="font-mono font-bold text-white">{saleTimeLeft}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : null}
          <div className={`${(activeSale as any).bannerImage ? "" : "py-12 bg-gradient-to-br from-amber-50 to-orange-50"}`}>
          <div className="container mx-auto px-4">
            {!(activeSale as any).bannerImage && (
            <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                <Zap className="h-6 w-6 text-orange-500 animate-pulse" />
                <h2 className="text-2xl font-serif font-bold">{activeSale.title}</h2>
                <span className="bg-orange-500 text-white text-sm font-bold px-3 py-1 rounded-full">{activeSale.discountPercent}% OFF</span>
              </div>
              <div className="flex items-center gap-2 bg-orange-100 border border-orange-200 px-4 py-2 rounded-full shadow-sm">
                <Clock className="h-4 w-4 text-orange-600" />
                <span className="font-mono font-bold text-orange-700">{saleTimeLeft}</span>
              </div>
            </div>
            )}
            {(() => {
              const saleProducts = (activeSale.productIds?.length ?? 0) > 0
                ? (productsData?.products ?? []).filter((p: any) => activeSale.productIds?.includes(p.id))
                : (productsData?.products ?? []).slice(0, 4);
              const mult = 1 - (activeSale.discountPercent ?? 0) / 100;
              return (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {saleProducts.slice(0, 4).map((product: any) => {
                    const price = parseFloat(String(product.price));
                    const salePrice = Math.round(price * mult);
                    return (
                      <div key={product.id} className="group rounded-xl border border-orange-200 bg-white shadow-sm hover:shadow-md overflow-hidden transition-all relative">
                        <div className="absolute top-2 left-2 z-10 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1">
                          <Zap className="h-3 w-3" />FLASH
                        </div>
                        <Link href={`/products/${product.id}`}>
                          <div className="aspect-square overflow-hidden bg-muted">
                            {product.images?.[0] ? (
                              <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center bg-orange-50">
                                <Zap className="h-10 w-10 text-orange-200" />
                              </div>
                            )}
                          </div>
                          <div className="p-3">
                            <h3 className="font-medium text-sm line-clamp-2 leading-tight mb-2">{product.name}</h3>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-base text-orange-600">₹{salePrice.toLocaleString()}</span>
                              <span className="text-xs text-muted-foreground line-through">₹{price.toLocaleString()}</span>
                              <span className="text-xs text-green-600 font-medium">{activeSale.discountPercent}% off</span>
                            </div>
                          </div>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
          </div>
        </section>
      )}

      {/* Latest Products */}
      <section className="py-12 bg-background">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-foreground">New Arrivals</h2>
            <Link href="/products" className="text-primary font-medium hover:underline text-sm">View All →</Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
            {productsData?.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      {testimonials && testimonials.length > 0 && (
        <section className="py-12 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-foreground">What Our Customers Say</h2>
              <p className="text-muted-foreground mt-2 text-sm">Trusted by families across India</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {testimonials.map((t) => (
                <div key={t.id} className="bg-card border border-border rounded-2xl p-5 relative flex flex-col gap-3 shadow-sm">
                  <Quote className="h-6 w-6 text-primary/20 absolute top-4 right-4" />
                  <div className="flex gap-0.5">
                    {[1,2,3,4,5].map(i => (
                      <Star key={i} className={`h-4 w-4 ${i <= Math.round(t.rating) ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/20"}`} />
                    ))}
                  </div>
                  {t.title && <p className="font-semibold text-sm">{t.title}</p>}
                  {t.body && <p className="text-sm text-muted-foreground leading-relaxed flex-1">{t.body}</p>}
                  {t.images?.length > 0 && (
                    <img src={t.images[0]} alt="" className="h-24 w-full object-cover rounded-lg" />
                  )}
                  <div className="flex items-center gap-2 pt-1 border-t border-border/50 mt-auto">
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="text-primary font-bold text-xs">{(t.userName ?? "C").charAt(0).toUpperCase()}</span>
                    </div>
                    <div>
                      <p className="text-xs font-medium">{t.userName ?? "Customer"}</p>
                      {t.isVerifiedPurchase && (
                        <p className="text-[10px] text-green-600 font-medium">✓ Verified Purchase</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="py-16 bg-primary text-primary-foreground text-center">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-serif font-bold mb-4">Are you a wholesaler?</h2>
          <p className="text-primary-foreground/80 mb-6 max-w-xl mx-auto">
            Join our wholesale program and get exclusive bulk pricing, early access to new collections, and dedicated support.
          </p>
          <Link href="/wholesale-apply">
            <Button variant="secondary" size="lg" className="font-bold">Apply for Wholesale Access</Button>
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}

function ProductCard({ product, saleBadge }: { product: any; saleBadge?: boolean }) {
  const price = parseFloat(product.price);
  const discountPrice = product.discountPrice ? parseFloat(product.discountPrice) : null;

  return (
    <div className="group rounded-xl border border-border bg-card shadow-sm transition-all hover:shadow-md overflow-hidden">
      <Link href={`/products/${product.id}`}>
        <div className="aspect-square overflow-hidden bg-muted relative">
          {product.images?.[0] ? (
            <img src={product.images[0]} alt={product.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
          ) : (
            <img src="/images/product-camphor.png" alt={product.name} className="h-full w-full object-cover" />
          )}
          {(product.onSale || saleBadge) && (
            <div className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-xs font-bold px-2 py-1 rounded">
              SALE
            </div>
          )}
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="bg-black/70 text-white text-xs font-bold px-3 py-1.5 rounded">OUT OF STOCK</span>
            </div>
          )}
        </div>
        <div className="p-3">
          <h3 className="font-medium text-sm line-clamp-2 text-card-foreground group-hover:text-primary transition-colors leading-tight">
            {product.name}
          </h3>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <span className="font-bold text-base text-primary">₹{(discountPrice ?? price).toLocaleString()}</span>
            {discountPrice && (
              <span className="text-xs text-muted-foreground line-through">₹{price.toLocaleString()}</span>
            )}
            {discountPrice && (
              <span className="text-xs text-green-600 font-medium">
                {Math.round((1 - discountPrice / price) * 100)}% off
              </span>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}
