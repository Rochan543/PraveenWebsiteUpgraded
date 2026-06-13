import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListPromoCodes, useCreatePromoCode, useUpdatePromoCode, useDeletePromoCode,
  getListPromoCodesQueryKey, useListCategories, useListProducts,
} from "@workspace/api-client-react";
import type { PromoCode } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Tag, Check, X } from "lucide-react";

const EMPTY_FORM = {
  code: "",
  description: "",
  discountType: "percentage" as "percentage" | "fixed",
  discountValue: 10,
  minOrderValue: 0,
  usageLimit: "",
  expiryDate: "",
  isActive: true,
  applicableCategories: [] as number[],
  applicableProducts: [] as number[],
};

function MultiCheckList<T extends { id: number; name: string }>({
  items, selected, onChange, label,
}: { items: T[]; selected: number[]; onChange: (ids: number[]) => void; label: string }) {
  function toggle(id: number) {
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  }
  return (
    <div>
      <Label className="mb-1 block">
        {label}{" "}
        <span className="text-xs font-normal text-muted-foreground">
          {selected.length > 0 ? `(${selected.length} selected)` : "(all — blank means no restriction)"}
        </span>
      </Label>
      <div className="border rounded-lg max-h-36 overflow-y-auto divide-y bg-background">
        {items.map((item) => (
          <label key={item.id} className="flex items-center gap-3 px-3 py-2 hover:bg-muted/50 cursor-pointer">
            <input
              type="checkbox"
              checked={selected.includes(item.id)}
              onChange={() => toggle(item.id)}
              className="rounded"
            />
            <span className="text-sm">{item.name}</span>
          </label>
        ))}
        {items.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-3">Loading…</p>
        )}
      </div>
    </div>
  );
}

export default function AdminPromoCodes() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PromoCode | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: promos, isLoading } = useListPromoCodes();
  const { data: categories } = useListCategories();
  const { data: productsData } = useListProducts();

  const { mutate: create, isPending: creating } = useCreatePromoCode({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPromoCodesQueryKey() });
        toast({ title: "Promo code created!" });
        resetForm();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: update, isPending: updating } = useUpdatePromoCode({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPromoCodesQueryKey() });
        toast({ title: "Promo code updated!" });
        resetForm();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: remove } = useDeletePromoCode({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPromoCodesQueryKey() });
        toast({ title: "Promo code deleted" });
      },
      onError: () => toast({ title: "Error deleting", variant: "destructive" }),
    },
  });

  function resetForm() {
    setForm(EMPTY_FORM);
    setShowForm(false);
    setEditing(null);
  }

  function openEdit(p: PromoCode) {
    setEditing(p);
    setForm({
      code: p.code,
      description: p.description ?? "",
      discountType: p.discountType as "percentage" | "fixed",
      discountValue: p.discountValue,
      minOrderValue: p.minOrderValue,
      usageLimit: p.usageLimit != null ? String(p.usageLimit) : "",
      expiryDate: p.expiryDate ? p.expiryDate.slice(0, 16) : "",
      isActive: p.isActive,
      applicableCategories: p.applicableCategories ?? [],
      applicableProducts: p.applicableProducts ?? [],
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload: any = {
      code: form.code.toUpperCase(),
      description: form.description || undefined,
      discountType: form.discountType,
      discountValue: form.discountValue,
      minOrderValue: form.minOrderValue,
      usageLimit: form.usageLimit ? parseInt(form.usageLimit, 10) : undefined,
      expiryDate: form.expiryDate || undefined,
      isActive: form.isActive,
      applicableCategories: form.applicableCategories.length > 0 ? form.applicableCategories : undefined,
      applicableProducts: form.applicableProducts.length > 0 ? form.applicableProducts : undefined,
    };
    if (editing) {
      update({ id: editing.id, data: payload });
    } else {
      create(payload);
    }
  }

  const allProducts = productsData?.products ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Promo Codes</h1>
          <Button
            onClick={() => {
              if (showForm && !editing) { resetForm(); } else { setEditing(null); setForm(EMPTY_FORM); setShowForm(true); }
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            {showForm && !editing ? "Cancel" : "New Promo Code"}
          </Button>
        </div>

        {showForm && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-primary" />
                {editing ? `Edit: ${editing.code}` : "New Promo Code"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <Label>Code *</Label>
                    <Input
                      value={form.code}
                      onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                      placeholder="e.g. SUMMER20"
                      required
                    />
                  </div>
                  <div>
                    <Label>Discount Type *</Label>
                    <select
                      className="w-full border rounded-md px-3 py-2 text-sm bg-background h-10"
                      value={form.discountType}
                      onChange={(e) => setForm({ ...form, discountType: e.target.value as "percentage" | "fixed" })}
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                  </div>
                  <div>
                    <Label>Discount Value *</Label>
                    <Input
                      type="number" min="0" step="0.01"
                      value={form.discountValue}
                      onChange={(e) => setForm({ ...form, discountValue: parseFloat(e.target.value) })}
                      required
                    />
                  </div>
                  <div>
                    <Label>Min Order Value (₹)</Label>
                    <Input
                      type="number" min="0"
                      value={form.minOrderValue}
                      onChange={(e) => setForm({ ...form, minOrderValue: parseFloat(e.target.value) })}
                    />
                  </div>
                  <div>
                    <Label>Usage Limit (blank = unlimited)</Label>
                    <Input
                      type="number" min="1"
                      value={form.usageLimit}
                      onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                      placeholder="Unlimited"
                    />
                  </div>
                  <div>
                    <Label>Expiry Date</Label>
                    <Input
                      type="datetime-local"
                      value={form.expiryDate}
                      onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <Label>Description</Label>
                    <Input
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Short description shown to users"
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
                  </div>
                </div>

                {/* Product & Category Targeting */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <MultiCheckList
                    label="Applicable Categories"
                    items={categories ?? []}
                    selected={form.applicableCategories}
                    onChange={(ids) => setForm({ ...form, applicableCategories: ids })}
                  />
                  <MultiCheckList
                    label="Applicable Products"
                    items={allProducts}
                    selected={form.applicableProducts}
                    onChange={(ids) => setForm({ ...form, applicableProducts: ids })}
                  />
                </div>

                <div className="flex gap-2">
                  <Button type="submit" disabled={creating || updating}>
                    {creating || updating ? "Saving…" : editing ? "Update" : "Create"}
                  </Button>
                  <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
          </div>
        ) : promos?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Tag className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No promo codes yet. Create your first one!</p>
          </div>
        ) : (
          <div className="rounded-md border bg-card overflow-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="p-3 text-left font-medium">Code</th>
                  <th className="p-3 text-left font-medium">Type</th>
                  <th className="p-3 text-left font-medium">Value</th>
                  <th className="p-3 text-left font-medium">Min Order</th>
                  <th className="p-3 text-left font-medium">Usage</th>
                  <th className="p-3 text-left font-medium">Scope</th>
                  <th className="p-3 text-left font-medium">Expiry</th>
                  <th className="p-3 text-left font-medium">Status</th>
                  <th className="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {promos?.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="p-3">
                      <span className="font-mono font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">{p.code}</span>
                      {p.description && <p className="text-xs text-muted-foreground mt-0.5">{p.description}</p>}
                    </td>
                    <td className="p-3 capitalize">{p.discountType}</td>
                    <td className="p-3 font-medium">
                      {p.discountType === "percentage" ? `${p.discountValue}%` : `₹${p.discountValue}`}
                    </td>
                    <td className="p-3">₹{p.minOrderValue}</td>
                    <td className="p-3">
                      {p.usageCount}{p.usageLimit != null ? `/${p.usageLimit}` : ""}
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">
                      {(p.applicableCategories?.length ?? 0) + (p.applicableProducts?.length ?? 0) === 0
                        ? "All"
                        : `${p.applicableCategories?.length ?? 0}cat / ${p.applicableProducts?.length ?? 0}prod`}
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {p.expiryDate ? new Date(p.expiryDate).toLocaleDateString("en-IN") : "—"}
                    </td>
                    <td className="p-3">
                      {p.isActive ? (
                        <span className="flex items-center gap-1 text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded-full w-fit">
                          <Check className="h-3 w-3" />Active
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full w-fit">
                          <X className="h-3 w-3" />Inactive
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openEdit(p)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm" variant="ghost" className="text-destructive hover:text-destructive"
                          onClick={() => { if (confirm(`Delete ${p.code}?`)) remove(p.id); }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
