import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { BottomNav } from "./BottomNav";
import { LayoutDashboard, ShoppingBag, MapPin, User as UserIcon, RefreshCcw, LogOut, Package, ShoppingCart, Heart, ChevronRight } from "lucide-react";
import { ChatWidget } from "@/components/ChatWidget";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";

function CartBadge() {
  const { isAuthenticated } = useAuth();
  const { data: cart } = useGetCart({ query: { queryKey: getGetCartQueryKey(), enabled: isAuthenticated, staleTime: 30000 } });
  const count = cart?.items?.length ?? 0;
  if (!count) return null;
  return (
    <span className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center rounded-full bg-accent text-[9px] font-bold text-accent-foreground">
      {count > 9 ? "9+" : count}
    </span>
  );
}

const links = [
  { href: "/user/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/user/products", label: "Shop", icon: Package },
  { href: "/user/cart", label: "Cart", icon: ShoppingCart },
  { href: "/user/orders", label: "My Orders", icon: ShoppingBag },
  { href: "/user/wishlist", label: "Wishlist", icon: Heart },
  { href: "/user/addresses", label: "Addresses", icon: MapPin },
  { href: "/user/profile", label: "Profile", icon: UserIcon },
  { href: "/user/returns", label: "Returns", icon: RefreshCcw },
];

export function UserLayout({ children, title }: { children: React.ReactNode; title: string }) {
  const [location] = useLocation();
  const { logout, user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-muted/30 pb-16 md:pb-0">
      {/* Mobile Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background shadow-sm">
        <div className="flex h-14 items-center justify-between px-4">
          <Link href="/" className="font-serif text-lg font-bold text-primary">
            VR Camphor
          </Link>
          {/* Desktop welcome */}
          <span className="hidden md:block text-sm text-muted-foreground">
            Welcome, {user?.name}
          </span>
          {/* Mobile icons */}
          <div className="flex items-center gap-1 md:gap-3">
            <Link href="/user/wishlist" className="relative p-2 text-muted-foreground hover:text-foreground md:hidden">
              <Heart className="h-5 w-5" />
            </Link>
            <Link href="/user/cart" className="relative p-2 text-muted-foreground hover:text-foreground md:hidden">
              <div className="relative">
                <ShoppingCart className="h-5 w-5" />
                <CartBadge />
              </div>
            </Link>
            <Button variant="ghost" size="icon" onClick={logout} className="hidden md:flex text-muted-foreground hover:text-foreground h-8 w-8" title="Logout">
              <LogOut className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={logout} className="hidden lg:flex text-primary border-primary hover:bg-primary hover:text-primary-foreground text-xs h-8">
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto flex flex-1 px-3 sm:px-4 py-4 sm:py-6 md:py-8 gap-0 md:gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden w-52 shrink-0 flex-col gap-1 md:flex">
          <div className="mb-4 px-3">
            <p className="text-xs text-muted-foreground mb-1">Logged in as</p>
            <h2 className="text-sm font-bold text-foreground truncate">{user?.name}</h2>
          </div>
          {links.map((link) => {
            const isActive = location === link.href || (link.href !== "/user/dashboard" && location.startsWith(link.href));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{link.label}</span>
                {isActive && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
              </Link>
            );
          })}
          <div className="mt-4 pt-4 border-t">
            <button
              onClick={logout}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground w-full transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Logout
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          <div className="mb-4 md:hidden">
            <h1 className="text-xl font-bold text-foreground">{title}</h1>
          </div>
          <div className="hidden mb-5 md:block">
            <h1 className="text-2xl font-bold text-foreground">{title}</h1>
          </div>
          {children}
        </main>
      </div>

      <ChatWidget />
      <BottomNav />
    </div>
  );
}
