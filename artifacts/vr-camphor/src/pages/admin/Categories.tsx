import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListCategories, useCreateCategory, useDeleteCategory, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

export default function AdminCategories() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ name: "", description: "", imageUrl: "" });
  const [showForm, setShowForm] = useState(false);

  const { data: categories, isLoading } = useListCategories();
  const { mutate: createCategory, isPending } = useCreateCategory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        toast({ title: "Category created!" });
        setForm({ name: "", description: "", imageUrl: "" });
        setShowForm(false);
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: deleteCategory } = useDeleteCategory({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
        toast({ title: "Category deleted" });
      },
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Categories</h1>
          <Button onClick={() => setShowForm((p) => !p)}><Plus className="h-4 w-4 mr-2" />{showForm ? "Cancel" : "Add Category"}</Button>
        </div>

        {showForm && (
          <Card>
            <CardHeader><CardTitle>New Category</CardTitle></CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); createCategory({ data: { name: form.name, description: form.description || undefined, imageUrl: form.imageUrl || undefined } }); }}>
                <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Camphor Garlands" /></div>
                <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional description" /></div>
                <div><Label>Image URL</Label><Input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." /></div>
                <Button type="submit" disabled={isPending || !form.name}>{isPending ? "Creating..." : "Create Category"}</Button>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="text-center py-8">Loading...</div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories?.map((cat) => (
              <Card key={cat.id} className="relative">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {cat.imageUrl ? (
                        <img src={cat.imageUrl} alt={cat.name} className="h-12 w-12 rounded-lg object-cover" />
                      ) : (
                        <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-serif text-xl">{cat.name.charAt(0)}</div>
                      )}
                      <div>
                        <p className="font-semibold">{cat.name}</p>
                        <p className="text-xs text-muted-foreground">{cat.productCount} products</p>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => { if (confirm("Delete this category?")) deleteCategory({ id: cat.id }); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  {cat.description && <p className="text-sm text-muted-foreground mt-3">{cat.description}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
