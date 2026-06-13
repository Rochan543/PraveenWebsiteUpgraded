import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListFlashSales, useCreateFlashSale, useUpdateFlashSale, useDeleteFlashSale,
  useListProducts, getListFlashSalesQueryKey,
} from "@workspace/api-client-react";
import type { FlashSale } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Plus, Zap, Trash2, Clock, Image, Pencil } from "lucide-react";
import { ImageUpload } from "@/components/ImageUpload";

const EMPTY_FORM = {
  title: "",
  description: "",
  discountPercent: 10,
  startTime: "",
  endTime: "",
  bannerImage: "",
  isActive: true,
  selectedProductIds: [] as number[],
};

export default function AdminFlashSales() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<FlashSale | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: sales, isLoading } = useListFlashSales();
  const { data: productsData } = useListProducts();

  const { mutate: create, isPending: creating } = useCreateFlashSale({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFlashSalesQueryKey() });
        toast({ title: "Flash sale created!" });
        resetForm();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: update, isPending: updating } = useUpdateFlashSale({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFlashSalesQueryKey() });
        toast({ title: "Flash sale updated!" });
        resetForm();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: deleteSale } = useDeleteFlashSale({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFlashSalesQueryKey() });
        toast({ title: "Flash sale deleted" });
      },
    },
  });

  function resetForm() {
    setForm(EMPTY_FORM);
    setShowForm(false);
    setEditing(null);
  }

  function openEdit(s: FlashSale) {
    setEditing(s);
    setForm({
      title: s.title,
      description: s.description ?? "",
      discountPercent: s.discountPercent,
      startTime: s.startTime ? s.startTime.slice(0, 16) : "",
      endTime: s.endTime ? s.endTime.slice(0, 16) : "",
      bannerImage: (s as any).bannerImage ?? "",
      isActive: s.isActive,
      selectedProductIds: (s as any).productIds ?? [],
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleProduct(id: number) {
    setForm((prev) => ({
      ...prev,
      selectedProductIds: prev.selectedProductIds.includes(id)
        ? prev.selectedProductIds.filter((p) => p !== id)
        : [...prev.selectedProductIds, id],
    }));
  }

  function buildPayload() {
    return {
      title: form.title,
      description: form.description || undefined,
      discountPercent: form.discountPercent,
      startTime: form.startTime,
      endTime: form.endTime,
      productIds: form.selectedProductIds.length > 0 ? form.selectedProductIds : undefined,
      isActive: form.isActive,
      bannerImage: form.bannerImage || undefined,
    };
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      update({ id: editing.id, data: buildPayload() });
    } else {
      create({ data: buildPayload() });
    }
  }

  function getTimeRemaining(endTime: string) {
    const diff = new Date(endTime).getTime() - Date.now();
    if (diff <= 0) return "Ended";
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return `${hours}h ${mins}m remaining`;
  }

  const allProducts = productsData?.products ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Flash Sales</h1>
          <Button onClick={() => { if (showForm && !editing) { resetForm(); } else { setEditing(null); setForm(EMPTY_FORM); setShowForm(true); } }}>
            <Plus className="h-4 w-4 mr-2" />{showForm && !editing ? "Cancel" : "Create Sale"}
          </Button>
        </div>

        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-yellow-500" />
                {editing ? `Edit: ${editing.title}` : "New Flash Sale"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Title *</Label>
                    <Input
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Diwali Special"
                      required
                    />
                  </div>
                  <div>
                    <Label>Discount %</Label>
                    <Input
                      type="number" min="1" max="100"
                      value={form.discountPercent}
                      onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label>Start Time</Label>
                    <Input
                      type="datetime-local"
                      value={form.startTime}
                      onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label>End Time</Label>
                    <Input
                      type="datetime-local"
                      value={form.endTime}
                      onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Description</Label>
                    <Input
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Optional description shown to customers"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="flex items-center gap-1"><Image className="h-3.5 w-3.5" />Banner Image</Label>
                    <ImageUpload
                      value={form.bannerImage}
                      onChange={(url) => setForm({ ...form, bannerImage: url })}
                      label="Upload Banner Image"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Or paste an image URL:</p>
                    <Input
                      className="mt-1"
                      value={form.bannerImage}
                      onChange={(e) => setForm({ ...form, bannerImage: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <Label>Active</Label>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, isActive: !form.isActive })}
                      className={`relative inline-flex h-6 w-11 rounded-full transition-colors focus:outline-none ${form.isActive ? "bg-primary" : "bg-muted-foreground/30"}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${form.isActive ? "translate-x-5" : "translate-x-0.5"}`} />
                    </button>
                    <span className="text-xs text-muted-foreground">{form.isActive ? "Sale is live" : "Saved as draft"}</span>
                  </div>
                </div>

                {/* Product Multi-Select */}
                <div>
                  <Label className="mb-1 block">
                    Products{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      {form.selectedProductIds.length > 0
                        ? `(${form.selectedProductIds.length} selected)`
                        : "(none selected — sale applies to all products)"}
                    </span>
                  </Label>
                  <div className="border rounded-lg max-h-48 overflow-y-auto divide-y bg-background">
                    {allProducts.map((p: any) => (
                      <label key={p.id} className="flex items-center gap-3 px-3 py-2 hover:bg-muted/50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.selectedProductIds.includes(p.id)}
                          onChange={() => toggleProduct(p.id)}
                          className="rounded"
                        />
                        <span className="text-sm flex-1">{p.name}</span>
                        <span className="text-xs text-muted-foreground">₹{Number(p.discountPrice ?? p.price).toLocaleString()}</span>
                      </label>
                    ))}
                    {allProducts.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">Loading products…</p>
                    )}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button type="submit" disabled={creating || updating || !form.title || !form.startTime || !form.endTime}>
                    {creating || updating ? "Saving…" : editing ? "Update Sale" : "Create Flash Sale"}
                  </Button>
                  <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
          </div>
        ) : (
          <div className="space-y-4">
            {sales?.map((s) => (
              <Card key={s.id} className={`border-l-4 ${s.isActive ? "border-l-yellow-400" : "border-l-gray-300 opacity-70"}`}>
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    {(s as any).bannerImage && (
                      <img
                        src={(s as any).bannerImage}
                        alt={s.title}
                        className="h-16 w-28 object-cover rounded-md border shrink-0"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Zap className="h-5 w-5 text-yellow-500 shrink-0" />
                        <h3 className="font-semibold text-lg">{s.title}</h3>
                        <span className="text-sm font-bold text-yellow-600 bg-yellow-100 px-2 py-0.5 rounded">{s.discountPercent}% OFF</span>
                        {s.isActive
                          ? <span className="text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Active</span>
                          : <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">Draft</span>}
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mt-2">
                        <Clock className="h-4 w-4" />
                        <span>{getTimeRemaining(s.endTime)}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(s.startTime).toLocaleString("en-IN")} → {new Date(s.endTime).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(s)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm" variant="ghost" className="text-destructive"
                        onClick={() => { if (confirm("Delete this flash sale?")) deleteSale({ id: s.id }); }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {sales?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">
                <Zap className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p>No flash sales yet.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
