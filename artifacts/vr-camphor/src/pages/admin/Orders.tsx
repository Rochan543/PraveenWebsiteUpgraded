import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListAllOrders, useUpdateOrderStatus, useAssignDeliveryPartner,
  useListDeliveryPartners, getListAllOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { Eye } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-blue-100 text-blue-700",
  packed: "bg-indigo-100 text-indigo-700",
  out_for_delivery: "bg-orange-100 text-orange-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  return_requested: "bg-pink-100 text-pink-700",
};

const STATUSES = ["pending", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"];

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [panelFilter, setPanelFilter] = useState<string>("");

  const { data: orders, isLoading } = useListAllOrders({ status: statusFilter || undefined, panel: panelFilter || undefined });
  const { data: partners } = useListDeliveryPartners();

  const { mutate: updateStatus } = useUpdateOrderStatus({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAllOrdersQueryKey() });
        toast({ title: "Status updated" });
      },
      onError: () => toast({ title: "Error updating status", variant: "destructive" }),
    },
  });

  const { mutate: assignPartner } = useAssignDeliveryPartner({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAllOrdersQueryKey() });
        toast({ title: "Delivery partner assigned" });
      },
      onError: () => toast({ title: "Error assigning partner", variant: "destructive" }),
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">All Orders</h1>

        <div className="flex gap-3 flex-wrap">
          <select className="border rounded-md px-3 py-2 text-sm bg-background" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
          </select>
          <select className="border rounded-md px-3 py-2 text-sm bg-background" value={panelFilter} onChange={(e) => setPanelFilter(e.target.value)}>
            <option value="">All Panels</option>
            <option value="user">User</option>
            <option value="wholesale">Wholesale</option>
          </select>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="rounded-md border bg-card overflow-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="p-3 text-left font-medium">Order #</th>
                  <th className="p-3 text-left font-medium">Customer</th>
                  <th className="p-3 text-left font-medium">Panel</th>
                  <th className="p-3 text-left font-medium">Status</th>
                  <th className="p-3 text-left font-medium">Delivery Partner</th>
                  <th className="p-3 text-left font-medium">Total</th>
                  <th className="p-3 text-left font-medium">Date</th>
                  <th className="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {orders?.map((o) => (
                  <tr key={o.id} className="hover:bg-muted/30">
                    <td className="p-3 font-medium text-primary">{o.orderNumber}</td>
                    <td className="p-3">
                      <p>{o.userName || "—"}</p>
                      <p className="text-xs text-muted-foreground">{o.userPhone || o.userEmail || ""}</p>
                    </td>
                    <td className="p-3">
                      <span className="text-xs capitalize bg-muted px-2 py-1 rounded">{o.panel}</span>
                    </td>
                    <td className="p-3">
                      <select
                        className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${STATUS_COLORS[o.status] ?? "bg-gray-100 text-gray-700"}`}
                        value={o.status}
                        onChange={(e) => updateStatus({ id: o.id, data: { status: e.target.value } })}
                      >
                        {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, " ")}</option>)}
                      </select>
                    </td>
                    <td className="p-3">
                      <select
                        className="text-xs border rounded px-2 py-1 bg-background w-36"
                        value={o.deliveryPartnerId ?? ""}
                        onChange={(e) => {
                          if (e.target.value) {
                            assignPartner({ id: o.id, data: { deliveryPartnerId: parseInt(e.target.value, 10) } });
                          }
                        }}
                      >
                        <option value="">{o.deliveryPartnerName ? o.deliveryPartnerName : "Assign..."}</option>
                        {partners?.map((p) => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3 font-medium">₹{o.total?.toLocaleString()}</td>
                    <td className="p-3 text-muted-foreground">
                      {new Date(o.createdAt ?? "").toLocaleDateString("en-IN")}
                    </td>
                    <td className="p-3 text-right">
                      <Link href={`/admin/orders/${o.id}`}>
                        <Button size="sm" variant="ghost"><Eye className="h-4 w-4" /></Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">No orders found</div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
