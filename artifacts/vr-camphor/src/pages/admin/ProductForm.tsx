import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetProduct, useCreateProduct, useUpdateProduct, useListCategories, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { ArrowLeft, Plus, Trash2, Image } from "lucide-react";
import { MultiImageUpload } from "@/components/ImageUpload";

interface Variant {
  color: string;
  colorCode: string;
  size: string;
  price: number;
  discountPrice: number;
  wholesalePrice: number;
  stock: number;
  sku: string;
}

export default function ProductForm() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const isEdit = !!id;
  const productId = isEdit ? parseInt(id!, 10) : undefined;

  const { data: product } = useGetProduct(productId!, { query: { queryKey: ["product", productId], enabled: isEdit } });
  const { data: categories } = useListCategories();

  const [form, setForm] = useState({
    name: "", description: "", categoryId: 0, price: 0, discountPrice: 0, stock: 0,
    images: [""],
    showInShowcase: true, showInUserPanel: true, showInWholesale: false,
    codAvailable: true, onSale: false, discountPercent: 0,
  });

  const [variants, setVariants] = useState<Variant[]>([]);

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        description: product.description ?? "",
        categoryId: product.categoryId,
        price: product.price,
        discountPrice: product.discountPrice ?? 0,
        stock: product.stock ?? 0,
        images: product.images?.length ? product.images : [""],
        showInShowcase: product.showInShowcase ?? true,
        showInUserPanel: product.showInUserPanel ?? true,
        showInWholesale: product.showInWholesale ?? false,
        codAvailable: product.codAvailable ?? true,
        onSale: product.onSale ?? false,
        discountPercent: product.discountPercent ?? 0,
      });
      if (product.variants && product.variants.length > 0) {
        setVariants(product.variants.map((v: any) => ({
          color: v.color ?? "",
          colorCode: v.colorCode ?? "",
          size: v.size ?? "",
          price: v.price ?? 0,
          discountPrice: v.discountPrice ?? 0,
          wholesalePrice: v.wholesalePrice ?? 0,
          stock: v.stock ?? 0,
          sku: v.sku ?? "",
        })));
      }
    }
  }, [product]);

  const { mutate: createProduct, isPending: creating } = useCreateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Product created!" });
        navigate("/admin/products");
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: updateProduct, isPending: updating } = useUpdateProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Product updated!" });
        navigate("/admin/products");
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  function addVariant() {
    setVariants([...variants, { color: "", colorCode: "", size: "", price: 0, discountPrice: 0, wholesalePrice: 0, stock: 0, sku: "" }]);
  }

  function removeVariant(idx: number) {
    setVariants(variants.filter((_, i) => i !== idx));
  }

  function updateVariant(idx: number, field: keyof Variant, value: string | number) {
    const updated = [...variants];
    (updated[idx] as any)[field] = value;
    setVariants(updated);
  }

  function addImage() {
    setForm({ ...form, images: [...form.images, ""] });
  }

  function removeImage(idx: number) {
    setForm({ ...form, images: form.images.filter((_, i) => i !== idx) });
  }

  function updateImage(idx: number, value: string) {
    const updated = [...form.images];
    updated[idx] = value;
    setForm({ ...form, images: updated });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const images = form.images.map(s => s.trim()).filter(Boolean);
    const data = {
      name: form.name,
      description: form.description || undefined,
      categoryId: form.categoryId,
      price: form.price,
      discountPrice: form.discountPrice || undefined,
      stock: form.stock,
      images,
      showInShowcase: form.showInShowcase,
      showInUserPanel: form.showInUserPanel,
      showInWholesale: form.showInWholesale,
      codAvailable: form.codAvailable,
      onSale: form.onSale,
      discountPercent: form.discountPercent || undefined,
      variants: variants.filter(v => v.color.trim()).map(v => ({
        color: v.color.trim(),
        colorCode: v.colorCode.trim() || undefined,
        size: v.size.trim() || undefined,
        price: v.price || form.price,
        discountPrice: v.discountPrice || undefined,
        wholesalePrice: v.wholesalePrice || undefined,
        stock: v.stock,
        sku: v.sku.trim() || undefined,
      })),
    };
    if (isEdit && productId) {
      updateProduct({ id: productId, data });
    } else {
      createProduct({ data });
    }
  }

  const isPending = creating || updating;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => navigate("/admin/products")}><ArrowLeft className="h-4 w-4 mr-2" />Back</Button>
          <h1 className="text-3xl font-bold">{isEdit ? "Edit Product" : "New Product"}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader><CardTitle>Basic Information</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Product name" /></div>
                  <div><Label>Description</Label><textarea className="w-full border rounded-md px-3 py-2 text-sm resize-none h-24 bg-background" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Product description" /></div>
                  <div>
                    <Label>Category *</Label>
                    <select className="w-full border rounded-md px-3 py-2 text-sm bg-background mt-1" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: parseInt(e.target.value) })}>
                      <option value="0">Select category...</option>
                      {categories?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </CardContent>
              </Card>

              {/* Product Images */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Image className="h-4 w-4" />Product Images</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <MultiImageUpload
                    values={form.images.filter(Boolean)}
                    onChange={(urls) => setForm({ ...form, images: urls.length ? urls : [""] })}
                    label="Upload"
                    maxImages={10}
                  />
                  <p className="text-xs text-muted-foreground mt-2">Or add image URLs directly:</p>
                  {form.images.map((img, idx) => (
                    <div key={idx} className="flex gap-2">
                      <Input
                        value={img}
                        onChange={(e) => updateImage(idx, e.target.value)}
                        placeholder={`Image URL ${idx + 1} (https://...)`}
                        className="flex-1"
                      />
                      {img && (
                        <img src={img} alt="" className="h-10 w-10 object-cover rounded border shrink-0" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      )}
                      {form.images.length > 1 && (
                        <Button type="button" size="icon" variant="ghost" className="text-destructive shrink-0" onClick={() => removeImage(idx)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" size="sm" variant="outline" onClick={addImage}><Plus className="h-3 w-3 mr-1" />Add URL</Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader><CardTitle>Pricing & Stock</CardTitle></CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div><Label>Price (₹) *</Label><Input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) })} /></div>
                  <div><Label>Discount Price (₹)</Label><Input type="number" min="0" step="0.01" value={form.discountPrice} onChange={(e) => setForm({ ...form, discountPrice: parseFloat(e.target.value) })} /></div>
                  <div><Label>Discount %</Label><Input type="number" min="0" max="100" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: parseFloat(e.target.value) })} /></div>
                  <div><Label>Base Stock</Label><Input type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: parseInt(e.target.value) })} /></div>
                </CardContent>
              </Card>

              {/* Variants */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Colors / Variants</CardTitle>
                    <Button type="button" size="sm" variant="outline" onClick={addVariant}><Plus className="h-3 w-3 mr-1" />Add Variant</Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {variants.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No variants added. Add variants for different colors or sizes.</p>
                  ) : (
                    variants.map((variant, idx) => (
                      <div key={idx} className="p-4 border rounded-lg space-y-3 bg-muted/20">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">Variant {idx + 1}</p>
                          <Button type="button" size="icon" variant="ghost" className="text-destructive h-7 w-7" onClick={() => removeVariant(idx)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <Label className="text-xs">Color Name *</Label>
                            <Input value={variant.color} onChange={(e) => updateVariant(idx, "color", e.target.value)} placeholder="e.g. Red, Gold, White" className="mt-1 h-8 text-sm" />
                          </div>
                          <div>
                            <Label className="text-xs">Color Hex Code</Label>
                            <div className="flex gap-2 mt-1">
                              <Input value={variant.colorCode} onChange={(e) => updateVariant(idx, "colorCode", e.target.value)} placeholder="#FF5733" className="h-8 text-sm flex-1" />
                              {variant.colorCode && <div className="h-8 w-8 rounded border shrink-0" style={{ backgroundColor: variant.colorCode }} />}
                            </div>
                          </div>
                          <div>
                            <Label className="text-xs">Size</Label>
                            <Input value={variant.size} onChange={(e) => updateVariant(idx, "size", e.target.value)} placeholder="e.g. Small, 2ft, 500g" className="mt-1 h-8 text-sm" />
                          </div>
                          <div>
                            <Label className="text-xs">SKU</Label>
                            <Input value={variant.sku} onChange={(e) => updateVariant(idx, "sku", e.target.value)} placeholder="e.g. VRC-RED-SM" className="mt-1 h-8 text-sm" />
                          </div>
                          <div>
                            <Label className="text-xs">Price (₹)</Label>
                            <Input type="number" min="0" step="0.01" value={variant.price} onChange={(e) => updateVariant(idx, "price", parseFloat(e.target.value))} className="mt-1 h-8 text-sm" />
                          </div>
                          <div>
                            <Label className="text-xs">Discount Price (₹)</Label>
                            <Input type="number" min="0" step="0.01" value={variant.discountPrice} onChange={(e) => updateVariant(idx, "discountPrice", parseFloat(e.target.value))} className="mt-1 h-8 text-sm" />
                          </div>
                          <div>
                            <Label className="text-xs">Wholesale Price (₹)</Label>
                            <Input type="number" min="0" step="0.01" value={variant.wholesalePrice} onChange={(e) => updateVariant(idx, "wholesalePrice", parseFloat(e.target.value))} className="mt-1 h-8 text-sm" />
                          </div>
                          <div>
                            <Label className="text-xs">Stock</Label>
                            <Input type="number" min="0" value={variant.stock} onChange={(e) => updateVariant(idx, "stock", parseInt(e.target.value))} className="mt-1 h-8 text-sm" />
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader><CardTitle>Visibility</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {[
                    { key: "showInShowcase", label: "Show in Showcase" },
                    { key: "showInUserPanel", label: "Show in User Panel" },
                    { key: "showInWholesale", label: "Show in Wholesale" },
                    { key: "codAvailable", label: "COD Available" },
                    { key: "onSale", label: "On Sale" },
                  ].map(({ key, label }) => (
                    <div key={key} className="flex items-center gap-2">
                      <input type="checkbox" id={key} checked={(form as any)[key]} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} className="rounded" />
                      <Label htmlFor={key}>{label}</Label>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {form.images.filter(Boolean).length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">Image Preview</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-2">
                      {form.images.filter(Boolean).map((img, idx) => (
                        <img key={idx} src={img} alt="" className="aspect-square object-cover rounded border" onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          <Button type="submit" disabled={isPending || !form.name || !form.categoryId || !form.price}>
            {isPending ? "Saving..." : isEdit ? "Update Product" : "Create Product"}
          </Button>
        </form>
      </div>
    </AdminLayout>
  );
}
