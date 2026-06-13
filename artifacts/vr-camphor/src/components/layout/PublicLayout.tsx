import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { ShoppingCart, Menu, Search, X, MapPin } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { BottomNav } from "./BottomNav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";

function CartBadge() {
  const { isAuthenticated } = useAuth();
  const { data: cart } = useGetCart({
    query: {
      queryKey: getGetCartQueryKey(),
      enabled: isAuthenticated,
      staleTime: 30000,
    },
  });
  const count = cart?.items?.length ?? 0;
  return (
    <Link href="/cart" className="relative">
      <Button variant="ghost" size="icon" className="text-primary hover:bg-primary/10">
        <ShoppingCart className="h-5 w-5" />
        {count > 0 && (
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </Button>
    </Link>
  );
}

// function LocationBar() {
//   const [pincode, setPincode] = useState(() => localStorage.getItem("deliveryPincode") || "");
//   const [editing, setEditing] = useState(false);
//   const [input, setInput] = useState("");

//   function save() {
//     if (input.match(/^\d{6}$/)) {
//       localStorage.setItem("deliveryPincode", input);
//       setPincode(input);
//     }
//     setEditing(false);
//   }

//   return (
//     <div className="bg-muted/60 border-b border-border px-4 py-1.5">
//       <div className="container mx-auto flex items-center gap-2 text-xs text-muted-foreground">
//         <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
//         {editing ? (
//           <form
//             onSubmit={(e) => { e.preventDefault(); save(); }}
//             className="flex items-center gap-2"
//           >
//             <Input
//               autoFocus
//               value={input}
//               onChange={(e) => setInput(e.target.value)}
//               maxLength={6}
//               placeholder="Enter 6-digit pincode"
//               className="h-5 w-32 text-xs py-0 px-2 border-primary/30"
//             />
//             <button type="submit" className="text-primary font-medium hover:underline">Save</button>
//             <button type="button" onClick={() => setEditing(false)} className="hover:underline">Cancel</button>
//           </form>
//         ) : (
//           <span>
//             Deliver to:{" "}
//             <button
//               onClick={() => { setInput(pincode); setEditing(true); }}
//               className="font-medium text-foreground hover:text-primary underline underline-offset-2 transition-colors"
//             >
//               {pincode ? pincode : "Enter Pincode"}
//             </button>
//           </span>
//         )}
//       </div>
//     </div>
//   );
// }

function LocationBar() {
  const [location, setLocation] = useState("Detecting location...");

  useEffect(() => {
    if (!navigator.geolocation) {
      setLocation("Location unavailable");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;

          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}`
          );

          const data = await response.json();

          const city =
            data.address.city ||
            data.address.town ||
            data.address.village ||
            data.address.state;

          const postcode = data.address.postcode;

          setLocation(
            city && postcode
              ? `${city} - ${postcode}`
              : "Location detected"
          );
        } catch {
          setLocation("Unable to detect location");
        }
      },
      () => {
        setLocation("Location permission denied");
      }
    );
  }, []);

  return (
    <div className="border-b border-border bg-muted/40 px-4 py-2 backdrop-blur">
      <div className="container mx-auto flex items-center gap-2 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />

        <span className="font-medium">
          Deliver to:
        </span>

        <span className="text-foreground font-semibold">
          {location}
        </span>
      </div>
    </div>
  );
}

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const { user, logout, isAuthenticated } = useAuth();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setLocation(`/products?search=${encodeURIComponent(searchQuery)}`);
      setIsSearchOpen(false);
      setSearchQuery("");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background pb-16 md:pb-0">
      {/* Top Promo Banner */}
      {/* <div className="bg-primary px-4 py-1.5 text-center text-xs font-medium text-primary-foreground tracking-wide">
        ✨ Free shipping on orders over ₹1000 ✨
      </div> */}
      <div className="relative overflow-hidden bg-primary py-2">
        <div className="animate-marquee whitespace-nowrap text-xs font-semibold tracking-wide text-primary-foreground">
          <span className="mx-8">
            ✨ Free shipping on orders over ₹1000 ✨
          </span>

          <span className="mx-8">
            🎉 Traditional Wedding Collections Available
          </span>

          <span className="mx-8">
            🚚 COD Available Across India
          </span>

          <span className="mx-8">
            💍 Premium Camphor Garland Works
          </span>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden text-primary">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] border-r-border bg-background sm:w-[400px]">
                <nav className="flex flex-col gap-4 mt-8">
                  <Link href="/" className="text-lg font-medium hover:text-primary">Home</Link>
                  <Link href="/categories" className="text-lg font-medium hover:text-primary">Categories</Link>
                  <Link href="/products" className="text-lg font-medium hover:text-primary">All Products</Link>
                  <Link href="/about" className="text-lg font-medium hover:text-primary">About Us</Link>
                  <Link href="/contact" className="text-lg font-medium hover:text-primary">Contact</Link>
                  <Link href="/faq" className="text-lg font-medium hover:text-primary">FAQ</Link>
                  {isAuthenticated && user?.role === "wholesale" && (
                    <Link href="/wholesale/dashboard" className="text-lg font-medium text-accent hover:text-accent/80">Wholesale Panel</Link>
                  )}
                  <div className="border-t pt-4 mt-2 space-y-2">
                    <Link href="/terms" className="text-sm text-muted-foreground hover:text-primary block">Terms & Conditions</Link>
                    <Link href="/privacy" className="text-sm text-muted-foreground hover:text-primary block">Privacy Policy</Link>
                    <Link href="/return-policy" className="text-sm text-muted-foreground hover:text-primary block">Return Policy</Link>
                    <Link href="/shipping-policy" className="text-sm text-muted-foreground hover:text-primary block">Shipping Policy</Link>
                  </div>
                </nav>
              </SheetContent>
            </Sheet>

            {/* <Link href="/" className="flex items-center gap-2">
              <span className="font-serif text-xl font-bold text-primary md:text-2xl tracking-tight">VR Camphor</span>
            </Link> */}
            <Link href="/" className="group flex items-center gap-3">
                {/* Logo Circle */}
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.6 }}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-red-800 via-red-700 to-yellow-600 shadow-lg ring-2 ring-yellow-500/30"
                >
                  <span className="text-sm font-bold text-white">
                    VR
                  </span>
                </motion.div>

                {/* Animated Text */}
                <div className="flex flex-col leading-none">
                  <motion.span
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.7 }}
                    className="bg-gradient-to-r from-red-900 via-red-700 to-yellow-600 bg-clip-text font-serif text-xl font-extrabold tracking-tight text-transparent md:text-2xl"
                  >
                    VR Camphor
                  </motion.span>

                  <motion.span
                    initial={{ opacity: 0, x: -15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.9 }}
                    className="text-[10px] font-semibold uppercase tracking-[0.25em] text-yellow-700 md:text-xs"
                  >
                    Garland Works
                  </motion.span>
                </div>
              </Link>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/categories" className="text-sm font-medium hover:text-primary transition-colors">Categories</Link>
            <Link href="/products" className="text-sm font-medium hover:text-primary transition-colors">Shop</Link>
            <Link href="/wholesale-apply" className="text-sm font-medium text-accent hover:text-accent/80 transition-colors">Wholesale</Link>
            <Link href="/faq" className="text-sm font-medium hover:text-primary transition-colors">FAQ</Link>
          </nav>

          <div className="flex items-center gap-2">
            {isSearchOpen ? (
              <form onSubmit={handleSearch} className="absolute inset-y-0 left-0 right-0 z-50 flex items-center bg-background px-4">
                <Input
                  autoFocus
                  type="search"
                  placeholder="Search products..."
                  className="h-10 w-full border-primary/20 bg-muted focus-visible:ring-primary"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Button type="button" variant="ghost" size="icon" className="absolute right-4" onClick={() => setIsSearchOpen(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </form>
            ) : (
              <Button variant="ghost" size="icon" onClick={() => setIsSearchOpen(true)} className="text-primary hover:bg-primary/10">
                <Search className="h-5 w-5" />
              </Button>
            )}

            <CartBadge />

            <div className="hidden md:block ml-2">
              {isAuthenticated ? (
                <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground" onClick={logout}>
                  Logout
                </Button>
              ) : (
                <Link href="/login">
                  <Button className="bg-primary text-primary-foreground hover:bg-primary/90">Login</Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Location Delivery Bar */}
      <LocationBar />

      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="bg-foreground text-background mt-12">
        <div className="container mx-auto px-4 py-12">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="font-serif text-lg font-bold mb-4">VR Camphor Garland Works</h3>
              <p className="text-sm text-background/70 leading-relaxed">
                Handcrafted traditional Indian wedding ornaments and camphor garlands, made with devotion.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-sm text-background/70">
                <li><Link href="/products" className="hover:text-background transition-colors">All Products</Link></li>
                <li><Link href="/categories" className="hover:text-background transition-colors">Categories</Link></li>
                <li><Link href="/about" className="hover:text-background transition-colors">About Us</Link></li>
                <li><Link href="/contact" className="hover:text-background transition-colors">Contact Us</Link></li>
                <li><Link href="/faq" className="hover:text-background transition-colors">FAQ</Link></li>
                <li><Link href="/wholesale-apply" className="hover:text-background transition-colors">Wholesale</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Policies</h4>
              <ul className="space-y-2 text-sm text-background/70">
                <li><Link href="/terms" className="hover:text-background transition-colors">Terms & Conditions</Link></li>
                <li><Link href="/privacy" className="hover:text-background transition-colors">Privacy Policy</Link></li>
                <li><Link href="/return-policy" className="hover:text-background transition-colors">Return Policy</Link></li>
                <li><Link href="/shipping-policy" className="hover:text-background transition-colors">Shipping Policy</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Customer Service</h4>
              <ul className="space-y-2 text-sm text-background/70">
                <li>📞 +91 98765 43210</li>
                <li>📧 support@vrcamphor.com</li>
                <li>⏰ Mon–Sat: 9AM – 6PM</li>
                <li className="pt-2">
                  <span className="bg-green-500 text-white text-xs px-2 py-1 rounded-full font-medium">COD Available</span>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-background/20 mt-8 pt-8 text-center text-xs text-background/50">
            <p>© {new Date().getFullYear()} VR Camphor Garland Works. All rights reserved.</p>
            <p className="mt-1">Handcrafted with love for every auspicious occasion.</p>
          </div>
        </div>
      </footer>

      <BottomNav />
    </div>
  );
}
