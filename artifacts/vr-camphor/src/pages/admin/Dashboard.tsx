import { AdminLayout } from "@/components/layout/AdminLayout";
import { useGetAdminDashboard, getGetAdminDashboardQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, ShoppingBag, Users, Store, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

const CLOUDINARY_CONFIGURED =
  typeof import.meta !== "undefined" &&
  !!import.meta.env?.VITE_CLOUDINARY_CLOUD_NAME;

export default function AdminDashboard() {
  const { data, isLoading } = useGetAdminDashboard({
    query: { queryKey: getGetAdminDashboardQueryKey() }
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard Overview</h1>

        {!CLOUDINARY_CONFIGURED && (
          <div className="flex items-start gap-3 bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 text-sm">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-800">Cloudinary Not Configured</p>
              <p className="text-amber-700 mt-0.5">
                Image uploads are not available. Set <code className="bg-amber-100 px-1 rounded font-mono text-xs">CLOUDINARY_CLOUD_NAME</code>,{" "}
                <code className="bg-amber-100 px-1 rounded font-mono text-xs">CLOUDINARY_API_KEY</code>, and{" "}
                <code className="bg-amber-100 px-1 rounded font-mono text-xs">CLOUDINARY_API_SECRET</code> in your environment secrets to enable uploads.
              </p>
            </div>
          </div>
        )}
        
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-2xl font-bold">₹{data?.totalRevenue?.toLocaleString() || 0}</div>
              )}
              <p className="text-xs text-muted-foreground mt-1">₹{data?.todayRevenue || 0} today</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Orders</CardTitle>
              <ShoppingBag className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{data?.totalOrders || 0}</div>
              )}
              <p className="text-xs text-muted-foreground mt-1">{data?.pendingOrders || 0} pending</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
              <Users className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{data?.totalUsers || 0}</div>
              )}
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Wholesale Partners</CardTitle>
              <Store className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{data?.wholesaleUsers || 0}</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
              ) : (
                <div className="overflow-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th className="pb-3 font-medium">Order</th>
                        <th className="pb-3 font-medium">Customer</th>
                        <th className="pb-3 font-medium">Status</th>
                        <th className="pb-3 font-medium text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {data?.recentOrders?.slice(0, 5).map(order => (
                        <tr key={order.id}>
                          <td className="py-3"><Link href={`/admin/orders/${order.id}`} className="font-medium text-primary hover:underline">{order.orderNumber}</Link></td>
                          <td className="py-3">{order.userName || "Guest"}</td>
                          <td className="py-3">
                            <span className="text-xs uppercase bg-muted px-2 py-1 rounded">{order.status}</span>
                          </td>
                          <td className="py-3 text-right font-medium">₹{order.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
          
          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Top Products</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4"><Skeleton className="h-10 w-full" /></div>
              ) : (
                <div className="space-y-4">
                  {data?.topProducts?.slice(0, 5).map(product => (
                    <div key={product.productId} className="flex items-center justify-between">
                      <div className="space-y-1">
                        <p className="text-sm font-medium leading-none">{product.productName}</p>
                        <p className="text-xs text-muted-foreground">{product.totalSold} sold</p>
                      </div>
                      <div className="font-medium">₹{product.revenue.toLocaleString()}</div>
                    </div>
                  ))}
                  {(!data?.topProducts || data.topProducts.length === 0) && (
                    <p className="text-sm text-muted-foreground text-center py-4">No product data yet</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}