import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";

// Public Pages — eager (needed immediately on first load)
import Home from "@/pages/public/Home";
import Login from "@/pages/public/Login";
import AdminLogin from "@/pages/public/AdminLogin";
import DeliveryLogin from "@/pages/public/DeliveryLogin";
import Register from "@/pages/public/Register";
import Products from "@/pages/public/Products";
import ProductDetail from "@/pages/public/ProductDetail";
import Categories from "@/pages/public/Categories";
import Cart from "@/pages/public/Cart";
import About from "@/pages/public/About";
import Contact from "@/pages/public/Contact";
import Checkout from "@/pages/public/Checkout";
import Terms from "@/pages/public/Terms";
import Privacy from "@/pages/public/Privacy";
import ReturnPolicy from "@/pages/public/ReturnPolicy";
import ShippingPolicy from "@/pages/public/ShippingPolicy";
import FAQ from "@/pages/public/FAQ";
import WholesaleApply from "@/pages/public/WholesaleApply";

// User Pages — lazy
const UserDashboard = lazy(() => import("@/pages/user/Dashboard"));
const UserProducts = lazy(() => import("@/pages/user/Products"));
const UserProductDetail = lazy(() => import("@/pages/user/ProductDetail"));
const UserCart = lazy(() => import("@/pages/user/Cart"));
const UserCheckout = lazy(() => import("@/pages/user/Checkout"));
const UserOrders = lazy(() => import("@/pages/user/Orders"));
const UserOrderDetail = lazy(() => import("@/pages/user/OrderDetail"));
const UserTracking = lazy(() => import("@/pages/user/Tracking"));
const UserInvoice = lazy(() => import("@/pages/user/Invoice"));
const UserProfile = lazy(() => import("@/pages/user/Profile"));
const UserReturns = lazy(() => import("@/pages/user/Returns"));
const UserAddresses = lazy(() => import("@/pages/user/Addresses"));
const UserWishlist = lazy(() => import("@/pages/user/Wishlist"));

// Admin Pages — lazy
const AdminDashboard = lazy(() => import("@/pages/admin/Dashboard"));
const AdminProducts = lazy(() => import("@/pages/admin/Products"));
const AdminOrders = lazy(() => import("@/pages/admin/Orders"));
const AdminOrderDetail = lazy(() => import("@/pages/admin/OrderDetail"));
const AdminUsers = lazy(() => import("@/pages/admin/Users"));
const AdminCategories = lazy(() => import("@/pages/admin/Categories"));
const AdminWholesaleApplications = lazy(() => import("@/pages/admin/WholesaleApplications"));
const AdminDeliveryPartners = lazy(() => import("@/pages/admin/DeliveryPartners"));
const AdminFlashSales = lazy(() => import("@/pages/admin/FlashSales"));
const AdminPromoCodes = lazy(() => import("@/pages/admin/PromoCodes"));
const AdminCarousels = lazy(() => import("@/pages/admin/Carousels"));
const AdminChat = lazy(() => import("@/pages/admin/Chat"));
const AdminReturns = lazy(() => import("@/pages/admin/Returns"));
const AdminReviews = lazy(() => import("@/pages/admin/Reviews"));
const InvoicePrint = lazy(() => import("@/pages/admin/InvoicePrint"));
const ProductForm = lazy(() => import("@/pages/admin/ProductForm"));

// Wholesale Pages — lazy
const WholesaleDashboard = lazy(() => import("@/pages/wholesale/Dashboard"));
const WholesaleOrders = lazy(() => import("@/pages/wholesale/Orders"));
const WholesaleProducts = lazy(() => import("@/pages/wholesale/Products"));
const WholesaleProductDetail = lazy(() => import("@/pages/wholesale/ProductDetail"));
const WholesaleOrderDetail = lazy(() => import("@/pages/wholesale/OrderDetail"));
const WholesaleCart = lazy(() => import("@/pages/wholesale/Cart"));
const WholesaleCheckout = lazy(() => import("@/pages/wholesale/Checkout"));
const WholesaleInvoice = lazy(() => import("@/pages/wholesale/Invoice"));
const WholesaleTracking = lazy(() => import("@/pages/wholesale/Tracking"));
const WholesaleWishlist = lazy(() => import("@/pages/wholesale/Wishlist"));

// Delivery Pages — lazy
const DeliveryDashboard = lazy(() => import("@/pages/delivery/Dashboard"));
const DeliveryOrders = lazy(() => import("@/pages/delivery/Orders"));
const DeliveryHistory = lazy(() => import("@/pages/delivery/History"));
const DeliveryChat = lazy(() => import("@/pages/delivery/Chat"));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="h-8 w-8 rounded-full border-4 border-primary border-t-transparent animate-spin" />
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30000 },
  },
});

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
    <Switch>
      {/* Public Routes */}
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/delivery/login" component={DeliveryLogin} />
      <Route path="/register" component={Register} />
      <Route path="/products" component={Products} />
      <Route path="/products/:id" component={ProductDetail} />
      <Route path="/categories" component={Categories} />
      <Route path="/categories/:id">
        {(params) => { window.location.replace(`/products?category=${params.id}`); return null; }}
      </Route>
      <Route path="/wholesale-apply" component={WholesaleApply} />
      <Route path="/cart" component={Cart} />
      <Route path="/about" component={About} />
      <Route path="/contact" component={Contact} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/terms" component={Terms} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/return-policy" component={ReturnPolicy} />
      <Route path="/shipping-policy" component={ShippingPolicy} />
      <Route path="/faq" component={FAQ} />

      {/* User Routes */}
      <Route path="/user/dashboard">
        <ProtectedRoute allowedRoles={["user"]}><UserDashboard /></ProtectedRoute>
      </Route>
      <Route path="/user/products">
        <ProtectedRoute allowedRoles={["user"]}><UserProducts /></ProtectedRoute>
      </Route>
      <Route path="/user/products/:id">
        <ProtectedRoute allowedRoles={["user"]}><UserProductDetail /></ProtectedRoute>
      </Route>
      <Route path="/user/cart">
        <ProtectedRoute allowedRoles={["user"]}><UserCart /></ProtectedRoute>
      </Route>
      <Route path="/user/checkout">
        <ProtectedRoute allowedRoles={["user"]}><UserCheckout /></ProtectedRoute>
      </Route>
      <Route path="/user/orders">
        <ProtectedRoute allowedRoles={["user"]}><UserOrders /></ProtectedRoute>
      </Route>
      <Route path="/user/orders/:id/tracking">
        <ProtectedRoute allowedRoles={["user"]}><UserTracking /></ProtectedRoute>
      </Route>
      <Route path="/user/orders/:id/invoice">
        <ProtectedRoute allowedRoles={["user"]}><UserInvoice /></ProtectedRoute>
      </Route>
      <Route path="/user/orders/:id">
        <ProtectedRoute allowedRoles={["user"]}><UserOrderDetail /></ProtectedRoute>
      </Route>
      <Route path="/user/profile">
        <ProtectedRoute allowedRoles={["user"]}><UserProfile /></ProtectedRoute>
      </Route>
      <Route path="/user/returns">
        <ProtectedRoute allowedRoles={["user"]}><UserReturns /></ProtectedRoute>
      </Route>
      <Route path="/user/addresses">
        <ProtectedRoute allowedRoles={["user"]}><UserAddresses /></ProtectedRoute>
      </Route>
      <Route path="/user/wishlist">
        <ProtectedRoute allowedRoles={["user"]}><UserWishlist /></ProtectedRoute>
      </Route>

      {/* Admin Routes */}
      <Route path="/admin/dashboard">
        <ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>
      </Route>
      <Route path="/admin/products">
        <ProtectedRoute allowedRoles={["admin"]}><AdminProducts /></ProtectedRoute>
      </Route>
      <Route path="/admin/products/new">
        <ProtectedRoute allowedRoles={["admin"]}><ProductForm /></ProtectedRoute>
      </Route>
      <Route path="/admin/products/:id/edit">
        <ProtectedRoute allowedRoles={["admin"]}><ProductForm /></ProtectedRoute>
      </Route>
      <Route path="/admin/orders">
        <ProtectedRoute allowedRoles={["admin"]}><AdminOrders /></ProtectedRoute>
      </Route>
      <Route path="/admin/orders/:id">
        <ProtectedRoute allowedRoles={["admin"]}><AdminOrderDetail /></ProtectedRoute>
      </Route>
      <Route path="/admin/orders/:orderId/invoice">
        <ProtectedRoute allowedRoles={["admin", "delivery_partner"]}><InvoicePrint /></ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute allowedRoles={["admin"]}><AdminUsers /></ProtectedRoute>
      </Route>
      <Route path="/admin/categories">
        <ProtectedRoute allowedRoles={["admin"]}><AdminCategories /></ProtectedRoute>
      </Route>
      <Route path="/admin/wholesale-applications">
        <ProtectedRoute allowedRoles={["admin"]}><AdminWholesaleApplications /></ProtectedRoute>
      </Route>
      <Route path="/admin/delivery-partners">
        <ProtectedRoute allowedRoles={["admin"]}><AdminDeliveryPartners /></ProtectedRoute>
      </Route>
      <Route path="/admin/flash-sales">
        <ProtectedRoute allowedRoles={["admin"]}><AdminFlashSales /></ProtectedRoute>
      </Route>
      <Route path="/admin/promo-codes">
        <ProtectedRoute allowedRoles={["admin"]}><AdminPromoCodes /></ProtectedRoute>
      </Route>
      <Route path="/admin/carousels">
        <ProtectedRoute allowedRoles={["admin"]}><AdminCarousels /></ProtectedRoute>
      </Route>
      <Route path="/admin/chat">
        <ProtectedRoute allowedRoles={["admin"]}><AdminChat /></ProtectedRoute>
      </Route>
      <Route path="/admin/returns">
        <ProtectedRoute allowedRoles={["admin"]}><AdminReturns /></ProtectedRoute>
      </Route>
      <Route path="/admin/reviews">
        <ProtectedRoute allowedRoles={["admin"]}><AdminReviews /></ProtectedRoute>
      </Route>

      {/* Wholesale Routes */}
      <Route path="/wholesale/dashboard">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleDashboard /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/products">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleProducts /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/products/:id">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleProductDetail /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/cart">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleCart /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/checkout">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleCheckout /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/orders">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleOrders /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/orders/:id/tracking">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleTracking /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/orders/:id/invoice">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleInvoice /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/orders/:id">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleOrderDetail /></ProtectedRoute>
      </Route>
      <Route path="/wholesale/wishlist">
        <ProtectedRoute allowedRoles={["wholesale"]}><WholesaleWishlist /></ProtectedRoute>
      </Route>

      {/* Delivery Routes */}
      <Route path="/delivery/dashboard">
        <ProtectedRoute allowedRoles={["delivery_partner"]}><DeliveryDashboard /></ProtectedRoute>
      </Route>
      <Route path="/delivery/orders">
        <ProtectedRoute allowedRoles={["delivery_partner"]}><DeliveryOrders /></ProtectedRoute>
      </Route>
      <Route path="/delivery/history">
        <ProtectedRoute allowedRoles={["delivery_partner"]}><DeliveryHistory /></ProtectedRoute>
      </Route>
      <Route path="/delivery/chat">
        <ProtectedRoute allowedRoles={["delivery_partner"]}><DeliveryChat /></ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
