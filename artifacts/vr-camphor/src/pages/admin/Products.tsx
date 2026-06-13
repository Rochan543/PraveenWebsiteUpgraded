import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useListProducts, useDeleteProduct, getListProductsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Search, Star } from "lucide-react";
import { Link } from "wouter";

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useListProducts({ search, page, limit: 20 });
  const { mutate: deleteProduct } = useDeleteProduct({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "Product deleted" });
      },
      onError: () => toast({ title: "Error deleting product", variant: "destructive" }),
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Products</h1>
          <Link href="/admin/products/new">
            <Button><Plus className="h-4 w-4 mr-2" />Add Product</Button>
          </Link>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search products..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : (
          <div className="rounded-md border bg-card overflow-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="p-3 text-left font-medium">Product</th>
                  <th className="p-3 text-left font-medium">Price</th>
                  <th className="p-3 text-left font-medium">Stock</th>
                  <th className="p-3 text-left font-medium">Panels</th>
                  <th className="p-3 text-left font-medium">Rating</th>
                  <th className="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.products?.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {p.images?.[0] ? <img src={p.images[0]} alt={p.name} className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded bg-muted" />}
                        <div>
                          <p className="font-medium">{p.name}</p>
                          <p className="text-xs text-muted-foreground">{p.categoryName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <p className="font-medium">₹{p.discountPrice ?? p.price}</p>
                      {p.discountPrice && <p className="text-xs text-muted-foreground line-through">₹{p.price}</p>}
                    </td>
                    <td className="p-3">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${(p.stock ?? 0) > 10 ? "bg-green-100 text-green-700" : (p.stock ?? 0) > 0 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"}`}>
                        {p.stock ?? 0} units
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1 flex-wrap">
                        {p.showInShowcase && <span className="text-xs bg-blue-100 text-blue-700 px-1 rounded">Showcase</span>}
                        {p.showInUserPanel && <span className="text-xs bg-green-100 text-green-700 px-1 rounded">User</span>}
                        {p.showInWholesale && <span className="text-xs bg-orange-100 text-orange-700 px-1 rounded">Wholesale</span>}
                      </div>
                    </td>
                    <td className="p-3">
                      {p.rating && <span className="flex items-center gap-1 text-xs"><Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />{p.rating}</span>}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/admin/products/${p.id}/edit`}>
                          <Button size="sm" variant="ghost"><Edit className="h-4 w-4" /></Button>
                        </Link>
                        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => { if (confirm("Delete this product?")) deleteProduct({ id: p.id }); }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data?.products?.length === 0 && <div className="text-center py-8 text-muted-foreground">No products found</div>}
          </div>
        )}

        <div className="flex justify-between items-center text-sm text-muted-foreground">
          <span>{data?.total ?? 0} total products</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button size="sm" variant="outline" disabled={!data || (page * 20 >= (data.total ?? 0))} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
