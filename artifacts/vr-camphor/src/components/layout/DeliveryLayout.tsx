import { Link, useLocation } from "wouter";
import { LayoutGrid, Package, History, MessageCircle, LogOut } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const NAV_ITEMS = [
  { path: "/delivery/dashboard", label: "Dashboard", icon: LayoutGrid },
  { path: "/delivery/orders", label: "Orders", icon: Package },
  { path: "/delivery/history", label: "History", icon: History },
  { path: "/delivery/chat", label: "Chat", icon: MessageCircle },
];

export function DeliveryLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-primary text-primary-foreground sticky top-0 z-40 shadow-md">
        <div className="flex items-center justify-between px-4 h-14">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-primary-foreground/60">DELIVERY</p>
            <h1 className="font-bold text-base leading-tight">VR Camphor</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-primary-foreground/80 truncate max-w-[120px]">{user?.name}</span>
            <button
              onClick={logout}
              className="text-primary-foreground/70 hover:text-primary-foreground transition-colors p-1"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-4 pb-28 overflow-auto">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-border z-50 shadow-lg">
        <div className="flex">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const active = location === path || location.startsWith(path + "/");
            return (
              <Link
                key={path}
                href={path}
                className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-3 transition-colors ${
                  active ? "text-primary" : "text-muted-foreground hover:text-primary"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span className="text-[10px] font-medium">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
