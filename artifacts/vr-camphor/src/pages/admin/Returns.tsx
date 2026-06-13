import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useListReturns, useUpdateReturnStatus, getListReturnsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Package, CheckCircle, XCircle, Truck, ImageIcon } from "lucide-react";
import { useState } from "react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
  assigned: "bg-indigo-100 text-indigo-700",
  picked: "bg-green-100 text-green-700",
  completed: "bg-emerald-100 text-emerald-700",
};

const ISSUE_LABELS: Record<string, string> = {
  damaged: "Product Damaged",
  wrong_item: "Wrong Item",
  quality: "Quality Issue",
  not_as_described: "Not As Described",
  other: "Other",
};

const STATUSES = ["pending", "approved", "rejected", "assigned", "picked", "completed"];

export default function AdminReturns() {
  const queryClient = useQueryClient();
  const [deliveryPartnerInputs, setDeliveryPartnerInputs] = useState<Record<number, string>>({});

  const { data: returns, isLoading } = useListReturns({
    query: { queryKey: getListReturnsQueryKey() },
  });

  const { mutate: updateStatus } = useUpdateReturnStatus({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListReturnsQueryKey() });
        toast({ title: "Return updated" });
      },
      onError: () => toast({ title: "Error updating return", variant: "destructive" }),
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Return Requests</h1>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : returns?.length === 0 ? (
          <div className="text-center py-16">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No return requests yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {(returns as any[])?.map((r) => (
              <Card key={r.id}>
                <CardContent className="pt-6">
                  <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <p className="font-semibold text-primary">{r.orderNumber ?? `Order #${r.orderId}`}</p>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[r.status] ?? "bg-gray-100 text-gray-700"}`}>
                          {r.status}
                        </span>
                        {r.preferredResolution && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                            Wants: {r.preferredResolution.replace("_", " ")}
                          </span>
                        )}
                      </div>
                      <p className="text-sm">
                        <span className="font-medium">Issue:</span>{" "}
                        {r.issueType ? (ISSUE_LABELS[r.issueType] ?? r.issueType) : r.reason}
                      </p>
                      {r.description && <p className="text-sm text-muted-foreground mt-1">{r.description}</p>}
                      {r.deliveryPartnerName && (
                        <p className="text-xs text-indigo-600 mt-1">Assigned to: {r.deliveryPartnerName}</p>
                      )}
                      {r.imageProof?.length > 0 && (
                        <div className="flex gap-2 mt-2 flex-wrap">
                          <p className="text-xs text-muted-foreground flex items-center gap-1 w-full">
                            <ImageIcon className="h-3 w-3" /> Proof Images:
                          </p>
                          {r.imageProof.map((img: string, i: number) => (
                            <a key={i} href={img} target="_blank" rel="noopener noreferrer">
                              <img src={img} alt={`proof ${i + 1}`} className="h-14 w-14 rounded-lg object-cover border hover:opacity-80 transition-opacity" />
                            </a>
                          ))}
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-2">
                        {new Date(r.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 shrink-0 min-w-[180px]">
                      {r.status === "pending" && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="bg-green-600 hover:bg-green-700 flex-1"
                            onClick={() => updateStatus({ id: r.id, data: { status: "approved" } })}
                          >
                            <CheckCircle className="h-4 w-4 mr-1" />Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-destructive border-destructive flex-1"
                            onClick={() => { if (confirm("Reject this return?")) updateStatus({ id: r.id, data: { status: "rejected" } }); }}
                          >
                            <XCircle className="h-4 w-4 mr-1" />Reject
                          </Button>
                        </div>
                      )}

                      {r.status === "approved" && (
                        <div className="space-y-2">
                          <div className="flex gap-2">
                            <input
                              type="number"
                              placeholder="Delivery Partner ID"
                              className="flex-1 border rounded-md px-2 py-1.5 text-sm bg-background"
                              value={deliveryPartnerInputs[r.id] ?? ""}
                              onChange={(e) => setDeliveryPartnerInputs(prev => ({ ...prev, [r.id]: e.target.value }))}
                            />
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const dpId = parseInt(deliveryPartnerInputs[r.id] ?? "");
                                if (!dpId) return;
                                updateStatus({ id: r.id, data: { status: "assigned", deliveryPartnerId: dpId } as any });
                              }}
                            >
                              <Truck className="h-4 w-4" />
                            </Button>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full"
                            onClick={() => updateStatus({ id: r.id, data: { status: "picked" } })}
                          >
                            <Truck className="h-4 w-4 mr-1" />Mark Picked Up
                          </Button>
                        </div>
                      )}

                      <select
                        className="border rounded-md px-3 py-1.5 text-sm bg-background"
                        value={r.status}
                        onChange={(e) => updateStatus({ id: r.id, data: { status: e.target.value } })}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
