import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { BottomNav } from "./BottomNav";
import { LayoutDashboard, Package, ShoppingBag, ShoppingCart, LogOut } from "lucide-react";
import { ChatWidget } from "@/components/ChatWidget";

export function WholesaleLayout({ children, title }: { children: React.ReactNode; title?: string }) {
  const [location] = useLocation();
  const { logout, user } = useAuth();

  const links = [
    { href: "/wholesale/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/wholesale/products", label: "Products", icon: Package },
    { href: "/wholesale/orders", label: "My Orders", icon: ShoppingBag },
    { href: "/wholesale/cart", label: "Cart", icon: ShoppingCart },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-muted/30 pb-16 md:pb-0">
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background shadow-sm">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Link href="/wholesale/dashboard" className="font-serif text-xl font-bold text-primary">VR Camphor</Link>
            <span className="hidden sm:inline text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Wholesale</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:block text-sm font-medium text-muted-foreground">
              {user?.businessName || user?.name}
            </span>
            <Button variant="outline" size="sm" onClick={logout} className="text-primary border-primary hover:bg-primary hover:text-primary-foreground">
              <LogOut className="h-4 w-4 sm:mr-2" /><span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto flex flex-1 px-4 py-8">
        <aside className="hidden w-56 shrink-0 flex-col gap-1 md:flex">
          <div className="mb-4 px-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Wholesale Panel</h2>
          </div>
          {links.map((link) => {
            const isActive = location === link.href || (link.href !== "/wholesale/dashboard" && location.startsWith(link.href));
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />{link.label}
              </Link>
            );
          })}
        </aside>

        <main className="flex-1 md:pl-8">
          {title && (
            <div className="mb-6">
              <h1 className="text-2xl font-bold text-foreground">{title}</h1>
            </div>
          )}
          {children}
        </main>
      </div>

      <ChatWidget />
      <BottomNav />
    </div>
  );
}
