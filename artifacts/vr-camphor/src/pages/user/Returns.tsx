import { useState } from "react";
import { UserLayout } from "@/components/layout/UserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useListReturns, useCreateReturn, getListReturnsQueryKey, useListOrders } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Package, Upload, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-blue-100 text-blue-700",
  rejected: "bg-red-100 text-red-700",
  assigned: "bg-indigo-100 text-indigo-700",
  picked: "bg-green-100 text-green-700",
  completed: "bg-emerald-100 text-emerald-700",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending Review",
  approved: "Approved",
  rejected: "Rejected",
  assigned: "Pickup Assigned",
  picked: "Picked Up",
  completed: "Completed",
};

const ISSUE_TYPES = [
  { value: "damaged", label: "Product Damaged" },
  { value: "wrong_item", label: "Wrong Item Received" },
  { value: "quality", label: "Quality Issue" },
  { value: "not_as_described", label: "Not As Described" },
  { value: "other", label: "Other" },
];

const RESOLUTIONS = [
  { value: "refund", label: "Full Refund" },
  { value: "replacement", label: "Replacement" },
  { value: "store_credit", label: "Store Credit" },
];

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

export default function UserReturns() {
  const queryClient = useQueryClient();
  const { token } = useAuth() as any;
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    orderId: 0,
    reason: "",
    description: "",
    issueType: "",
    preferredResolution: "",
    imageProof: [] as string[],
  });
  const [uploading, setUploading] = useState(false);

  const { data: returns, isLoading } = useListReturns();
  const { data: orders } = useListOrders();
  const { mutate: createReturn, isPending } = useCreateReturn({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListReturnsQueryKey() });
        toast({ title: "Return request submitted!" });
        setShowForm(false);
        setForm({ orderId: 0, reason: "", description: "", issueType: "", preferredResolution: "", imageProof: [] });
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("files", f));
      const r = await fetch(`${BASE()}/api/uploads`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
      const { urls } = await r.json();
      setForm((prev) => ({ ...prev, imageProof: [...prev.imageProof, ...urls] }));
    } catch {
      toast({ title: "Upload failed", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  }

  return (
    <UserLayout title="Returns">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold hidden md:block">Returns</h1>
          <Button size="sm" onClick={() => setShowForm((p) => !p)}>{showForm ? "Cancel" : "Request Return"}</Button>
        </div>

        {showForm && (
          <Card>
            <CardContent className="pt-6">
              <form
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  createReturn({
                    data: {
                      orderId: form.orderId,
                      reason: form.issueType
                        ? ISSUE_TYPES.find(t => t.value === form.issueType)?.label ?? form.reason
                        : form.reason,
                      description: form.description || undefined,
                      issueType: (form.issueType as any) || undefined,
                      imageProof: form.imageProof.length > 0 ? form.imageProof : undefined,
                      preferredResolution: (form.preferredResolution as any) || undefined,
                    } as any
                  });
                }}
              >
                <div>
                  <label className="text-sm font-medium">Order *</label>
                  <select
                    className="w-full border rounded-md px-3 py-2 text-sm bg-background mt-1"
                    value={form.orderId}
                    onChange={(e) => setForm({ ...form, orderId: parseInt(e.target.value) })}
                    required
                  >
                    <option value="0">Select delivered order...</option>
                    {orders?.filter(o => o.status === "delivered").map(o => (
                      <option key={o.id} value={o.id}>{o.orderNumber}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">Issue Type *</label>
                  <select
                    className="w-full border rounded-md px-3 py-2 text-sm bg-background mt-1"
                    value={form.issueType}
                    onChange={(e) => setForm({ ...form, issueType: e.target.value, reason: e.target.value ? (ISSUE_TYPES.find(t => t.value === e.target.value)?.label ?? "") : form.reason })}
                    required
                  >
                    <option value="">Select issue type...</option>
                    {ISSUE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>

                {!form.issueType && (
                  <div>
                    <label className="text-sm font-medium">Reason *</label>
                    <input
                      className="w-full border rounded-md px-3 py-2 text-sm mt-1 bg-background"
                      value={form.reason}
                      onChange={(e) => setForm({ ...form, reason: e.target.value })}
                      placeholder="Describe the reason..."
                      required={!form.issueType}
                    />
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium">Preferred Resolution</label>
                  <select
                    className="w-full border rounded-md px-3 py-2 text-sm bg-background mt-1"
                    value={form.preferredResolution}
                    onChange={(e) => setForm({ ...form, preferredResolution: e.target.value })}
                  >
                    <option value="">Select preferred resolution...</option>
                    {RESOLUTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">Description</label>
                  <textarea
                    className="w-full border rounded-md px-3 py-2 text-sm mt-1 h-20 bg-background resize-none"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Describe the issue in detail..."
                  />
                </div>

                <div>
                  <label className="text-sm font-medium block mb-1">Proof Images</label>
                  <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors w-fit">
                    <Upload className="h-4 w-4" />
                    {uploading ? "Uploading..." : "Upload Photos"}
                    <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} disabled={uploading} />
                  </label>
                  {form.imageProof.length > 0 && (
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {form.imageProof.map((img, i) => (
                        <div key={i} className="relative h-16 w-16 rounded-lg overflow-hidden border">
                          <img src={img} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            className="absolute top-0 right-0 bg-black/60 text-white rounded-full p-0.5"
                            onClick={() => setForm(prev => ({ ...prev, imageProof: prev.imageProof.filter((_, j) => j !== i) }))}
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button type="submit" disabled={isPending || !form.orderId || (!form.issueType && !form.reason)}>
                  {isPending ? "Submitting..." : "Submit Return Request"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : returns?.length === 0 ? (
          <div className="text-center py-16">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No return requests</p>
          </div>
        ) : (
          <div className="space-y-4">
            {(returns as any[])?.map((r) => (
              <Card key={r.id}>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium">{r.orderNumber}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        <span className="font-medium">Issue:</span>{" "}
                        {ISSUE_TYPES.find(t => t.value === r.issueType)?.label ?? r.reason}
                      </p>
                      {r.preferredResolution && (
                        <p className="text-xs text-muted-foreground">
                          Preferred: {RESOLUTIONS.find(res => res.value === r.preferredResolution)?.label}
                        </p>
                      )}
                      {r.description && <p className="text-sm text-muted-foreground mt-0.5">{r.description}</p>}
                      {r.deliveryPartnerName && r.status === "assigned" && (
                        <p className="text-xs text-indigo-600 mt-1 font-medium">Pickup by: {r.deliveryPartnerName}</p>
                      )}
                      {r.imageProof?.length > 0 && (
                        <div className="flex gap-1.5 mt-2">
                          {r.imageProof.map((img: string, i: number) => (
                            <img key={i} src={img} alt="" className="h-10 w-10 rounded-md object-cover border" />
                          ))}
                        </div>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">{new Date(r.createdAt).toLocaleDateString("en-IN")}</p>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full whitespace-nowrap ${STATUS_COLORS[r.status] ?? "bg-gray-100 text-gray-700"}`}>
                      {STATUS_LABELS[r.status] ?? r.status}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </UserLayout>
  );
}
