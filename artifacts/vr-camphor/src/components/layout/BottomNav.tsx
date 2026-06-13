import { Link, useLocation } from "wouter";
import { Home, Grid, ShoppingBag, User, LayoutDashboard, Truck, ShoppingCart, Package, Heart } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useGetCart, getGetCartQueryKey } from "@workspace/api-client-react";

function CartCount() {
  const { isAuthenticated } = useAuth();
  const { data: cart } = useGetCart({
    query: { queryKey: getGetCartQueryKey(), enabled: isAuthenticated, staleTime: 30000 },
  });
  const count = cart?.items?.length ?? 0;
  if (!count) return null;
  return (
    <span className="absolute -top-0.5 -right-0.5 h-4 w-4 flex items-center justify-center rounded-full bg-accent text-[9px] font-bold text-accent-foreground">
      {count > 9 ? "9+" : count}
    </span>
  );
}

export function BottomNav() {
  const [location] = useLocation();
  const { isUser, isWholesale, isAdmin, isDelivery, isAuthenticated } = useAuth();

  type NavLink = { href: string; label: string; icon: React.ComponentType<any>; badge?: React.ReactNode };

  let links: NavLink[];

  if (isAdmin) {
    links = [
      { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
      { href: "/admin/products", label: "Products", icon: Grid },
      { href: "/admin/users", label: "Users", icon: User },
    ];
  } else if (isDelivery) {
    links = [
      { href: "/delivery/dashboard", label: "Tasks", icon: Truck },
    ];
  } else if (isWholesale) {
    links = [
      { href: "/wholesale/dashboard", label: "Home", icon: Home },
      { href: "/wholesale/products", label: "Products", icon: Package },
      { href: "/wholesale/wishlist", label: "Wishlist", icon: Heart },
      { href: "/wholesale/orders", label: "Orders", icon: ShoppingBag },
      { href: "/wholesale/cart", label: "Cart", icon: ShoppingCart, badge: <CartCount /> },
    ];
  } else if (isUser) {
    links = [
      { href: "/user/dashboard", label: "Home", icon: Home },
      { href: "/user/products", label: "Shop", icon: Grid },
      { href: "/user/wishlist", label: "Wishlist", icon: Heart },
      { href: "/user/cart", label: "Cart", icon: ShoppingCart, badge: <CartCount /> },
      { href: "/user/profile", label: "Profile", icon: User },
    ];
  } else {
    links = [
      { href: "/", label: "Home", icon: Home },
      { href: "/categories", label: "Categories", icon: Grid },
      { href: "/products", label: "Shop", icon: ShoppingBag },
      { href: "/login", label: "Login", icon: User },
    ];
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-background pb-safe md:hidden shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
      <div className="flex h-16 items-center justify-around px-1">
        {links.map((link) => {
          const isActive = location === link.href || (link.href !== "/" && link.href !== "/user/dashboard" && link.href !== "/wholesale/dashboard" && location.startsWith(link.href));
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`relative flex flex-col items-center justify-center flex-1 h-full gap-0.5 ${isActive ? "text-primary" : "text-muted-foreground hover:text-primary"}`}
            >
              <div className="relative">
                <Icon className={`h-5 w-5 ${isActive ? "fill-primary/20" : ""}`} />
                {link.badge}
              </div>
              <span className="text-[9px] font-medium leading-none">{link.label}</span>
              {isActive && <div className="absolute bottom-0 inset-x-1/4 h-0.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
