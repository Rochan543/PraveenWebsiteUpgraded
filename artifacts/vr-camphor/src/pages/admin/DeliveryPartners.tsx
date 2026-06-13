import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListDeliveryPartners, useCreateDeliveryPartner, getListDeliveryPartnersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Plus, Truck } from "lucide-react";

export default function AdminDeliveryPartners() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });

  const { data: partners, isLoading } = useListDeliveryPartners();
  const { mutate: create, isPending } = useCreateDeliveryPartner({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListDeliveryPartnersQueryKey() });
        toast({ title: "Delivery partner created!" });
        setForm({ name: "", email: "", phone: "", password: "" });
        setShowForm(false);
      },
      onError: (e: any) => toast({ title: "Error", description: e?.data?.error || e?.message || "Failed to create delivery partner", variant: "destructive" }),
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Delivery Partners</h1>
          <Button onClick={() => setShowForm((p) => !p)}><Plus className="h-4 w-4 mr-2" />{showForm ? "Cancel" : "Add Partner"}</Button>
        </div>

        {showForm && (
          <Card>
            <CardHeader><CardTitle>New Delivery Partner</CardTitle></CardHeader>
            <CardContent>
              <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); create({ data: form }); }}>
                <div><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Full name" /></div>
                <div><Label>Email *</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" /></div>
                <div><Label>Password *</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Login password" /></div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={isPending || !form.name || !form.email || !form.password}>{isPending ? "Creating..." : "Create Account"}</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {isLoading ? <div className="text-center py-8">Loading...</div> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {partners?.map((p) => (
              <Card key={p.id}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Truck className="h-6 w-6 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold">{p.name}</p>
                      <p className="text-sm text-muted-foreground">{p.email}</p>
                      <p className="text-sm text-muted-foreground">{p.phone}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between text-sm">
                    <span className="text-muted-foreground">Total deliveries</span>
                    <span className="font-medium">{p.totalDeliveries}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
            {partners?.length === 0 && <div className="col-span-3 text-center py-8 text-muted-foreground">No delivery partners yet</div>}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
