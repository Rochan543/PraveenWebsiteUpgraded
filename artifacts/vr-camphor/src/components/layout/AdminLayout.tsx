import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard, ShoppingBag, Package, Tag, Users, Zap,
  MessageSquare, RotateCcw, Truck, LogOut, Menu, X, Store, Percent, ImageIcon, Star,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/wholesale-applications", label: "Wholesale", icon: Store },
  { href: "/admin/delivery-partners", label: "Delivery Partners", icon: Truck },
  { href: "/admin/flash-sales", label: "Flash Sales", icon: Zap },
  { href: "/admin/promo-codes", label: "Promo Codes", icon: Percent },
  { href: "/admin/carousels", label: "Carousels", icon: ImageIcon },
  { href: "/admin/returns", label: "Returns", icon: RotateCcw },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/chat", label: "Live Chat", icon: MessageSquare },
];

const DELIVERY_NAV = [
  { href: "/delivery/dashboard", label: "Dashboard", icon: LayoutDashboard },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { logout, user } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDelivery = user?.role === "delivery_partner";
  const navItems = isDelivery ? DELIVERY_NAV : NAV_ITEMS;

  const NavLinks = () => (
    <>
      {navItems.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            location === href || location.startsWith(href + "/")
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" />
          {label}
        </Link>
      ))}
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-muted/30">
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background shadow-sm">
        <div className="flex h-16 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 rounded-md hover:bg-muted"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <span className="font-serif text-xl font-bold text-primary">
              {isDelivery ? "VR Delivery" : "VR Admin"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:block">{user?.name}</span>
            <Button variant="ghost" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4 mr-1" />Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-56 flex-col border-r border-border bg-background p-3 gap-1 shrink-0">
          <NavLinks />
        </aside>

        {/* Mobile Sidebar */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
            <aside className="absolute left-0 top-0 bottom-0 w-64 bg-background border-r border-border p-4 flex flex-col gap-1 overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <span className="font-serif text-lg font-bold text-primary">
                  {isDelivery ? "VR Delivery" : "VR Admin"}
                </span>
                <button onClick={() => setMobileOpen(false)}>
                  <X className="h-5 w-5" />
                </button>
              </div>
              <NavLinks />
            </aside>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
