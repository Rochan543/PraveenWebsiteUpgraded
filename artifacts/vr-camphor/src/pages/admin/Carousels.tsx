import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListAdminCarousels, useCreateCarousel, useUpdateCarousel, useDeleteCarousel,
  getListAdminCarouselsQueryKey,
} from "@workspace/api-client-react";
import type { CarouselImage } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Image, GripVertical } from "lucide-react";
import { ImageUpload } from "@/components/ImageUpload";

const PANELS = [
  { value: "public", label: "Public" },
  { value: "user", label: "User" },
  { value: "wholesale", label: "Wholesale" },
  { value: "flash_sale", label: "Flash Sale" },
  { value: "festival", label: "Festival" },
  { value: "splash", label: "Splash Screen" },
];

const EMPTY_FORM = {
  panel: "public", title: "", subtitle: "", imageUrl: "",
  redirectLink: "", sortOrder: 0, isActive: true,
};

export default function AdminCarousels() {
  const queryClient = useQueryClient();
  const [activePanel, setActivePanel] = useState("public");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CarouselImage | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM, panel: "public" });

  const { data: carousels, isLoading } = useListAdminCarousels({ panel: activePanel });
  const { mutate: create, isPending: creating } = useCreateCarousel({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminCarouselsQueryKey() });
        toast({ title: "Carousel image added!" });
        resetForm();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: update, isPending: updating } = useUpdateCarousel({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAdminCarouselsQueryKey() });
        toast({ title: "Carousel image updated!" });
        resetForm();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: remove } = useDeleteCarousel({
    mutation: {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListAdminCarouselsQueryKey() }); toast({ title: "Image deleted" }); },
      onError: () => toast({ title: "Error deleting", variant: "destructive" }),
    },
  });

  function resetForm() {
    setForm({ ...EMPTY_FORM, panel: activePanel });
    setShowForm(false);
    setEditing(null);
  }

  function openEdit(c: CarouselImage) {
    setEditing(c);
    setForm({
      panel: c.panel,
      title: c.title ?? "",
      subtitle: c.subtitle ?? "",
      imageUrl: c.imageUrl,
      redirectLink: c.redirectLink ?? "",
      sortOrder: c.sortOrder,
      isActive: c.isActive,
    });
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.imageUrl) { toast({ title: "Please upload or enter an image URL", variant: "destructive" }); return; }
    const payload = {
      panel: form.panel,
      imageUrl: form.imageUrl,
      title: form.title || undefined,
      subtitle: form.subtitle || undefined,
      redirectLink: form.redirectLink || undefined,
      sortOrder: form.sortOrder,
      isActive: form.isActive,
    };
    if (editing) {
      update({ id: editing.id, data: payload });
    } else {
      create(payload as any);
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Carousel Images</h1>
          <Button onClick={() => { if (showForm && !editing) { resetForm(); } else { setEditing(null); setForm({ ...EMPTY_FORM, panel: activePanel }); setShowForm(true); } }}>
            <Plus className="h-4 w-4 mr-2" />{showForm && !editing ? "Cancel" : "Add Image"}
          </Button>
        </div>

        {showForm && (
          <Card>
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <Image className="h-4 w-4" />
                {editing ? "Edit Image" : "New Carousel Image"}
              </h3>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>Panel *</Label>
                    <select
                      className="w-full border rounded-md px-3 py-2 text-sm bg-background h-10"
                      value={form.panel}
                      onChange={(e) => setForm({ ...form, panel: e.target.value })}
                    >
                      {PANELS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <Label>Sort Order</Label>
                    <Input
                      type="number" min="0"
                      value={form.sortOrder}
                      onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value, 10) || 0 })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Image *</Label>
                    <ImageUpload
                      value={form.imageUrl}
                      onChange={(url) => setForm({ ...form, imageUrl: url })}
                      label="Click to Upload Image"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Or paste a URL instead:</p>
                    <Input
                      className="mt-1"
                      value={form.imageUrl}
                      onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <Label>Title</Label>
                    <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Banner headline" />
                  </div>
                  <div>
                    <Label>Subtitle</Label>
                    <Input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} placeholder="Supporting text" />
                  </div>
                  <div className="sm:col-span-2">
                    <Label>Redirect Link</Label>
                    <Input value={form.redirectLink} onChange={(e) => setForm({ ...form, redirectLink: e.target.value })} placeholder="/products?category=1 or external URL" />
                    {form.panel === "splash" && <p className="text-xs text-muted-foreground mt-1">For Splash Screen: users will be taken to this URL when they tap the splash image.</p>}
                  </div>
                  <div className="flex items-center gap-3">
                    <Label>Active</Label>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, isActive: !form.isActive })}
                      className={`relative inline-flex h-6 w-11 rounded-full transition-colors ${form.isActive ? "bg-primary" : "bg-muted-foreground/30"}`}
                    >
                      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${form.isActive ? "translate-x-5" : "translate-x-0.5"}`} />
                    </button>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={creating || updating}>
                    {creating || updating ? "Saving..." : editing ? "Update" : "Add Image"}
                  </Button>
                  <Button type="button" variant="outline" onClick={resetForm}>Cancel</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Panel Tabs */}
        <div className="flex gap-1 border-b overflow-x-auto">
          {PANELS.map((p) => (
            <button
              key={p.value}
              onClick={() => { setActivePanel(p.value); resetForm(); }}
              className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                activePanel === p.value ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {activePanel === "splash" && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-800">
            <strong>Splash Screen:</strong> Upload one image to show as a full-screen splash on app startup. Only the first active image will be shown. Users can skip after 4 seconds.
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48 w-full rounded-xl" />)}
          </div>
        ) : carousels?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Image className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No images for this panel yet.</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => { setForm({ ...EMPTY_FORM, panel: activePanel }); setShowForm(true); }}>
              <Plus className="h-4 w-4 mr-1" />Add First Image
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {carousels?.map((c) => (
              <div key={c.id} className={`relative group rounded-xl border overflow-hidden bg-card ${!c.isActive ? "opacity-50" : ""}`}>
                <div className={`${activePanel === "splash" ? "aspect-[9/16] max-h-64" : "aspect-[16/7]"} bg-muted overflow-hidden`}>
                  <img src={c.imageUrl} alt={c.title ?? ""} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" onError={(e) => { (e.target as HTMLImageElement).src = "https://placehold.co/400x150?text=Image"; }} />
                </div>
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <GripVertical className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
                        <p className="text-xs text-muted-foreground">Order: {c.sortOrder}</p>
                        {!c.isActive && <span className="text-xs bg-muted px-1.5 py-0.5 rounded">Inactive</span>}
                      </div>
                      {c.title && <p className="font-medium text-sm mt-1 truncate">{c.title}</p>}
                      {c.subtitle && <p className="text-xs text-muted-foreground truncate">{c.subtitle}</p>}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => openEdit(c)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                        onClick={() => { if (confirm("Delete this image?")) remove(c.id); }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
