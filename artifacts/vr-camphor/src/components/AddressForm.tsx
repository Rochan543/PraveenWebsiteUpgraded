import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateAddress, getListAddressesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";

interface AddressFormProps {
  onSuccess?: () => void;
}

export default function AddressForm({ onSuccess }: AddressFormProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    fullName: "", phone: "", addressLine1: "", addressLine2: "",
    city: "", state: "", pincode: "", isDefault: false,
  });

  const { mutate, isPending } = useCreateAddress({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAddressesQueryKey() });
        toast({ title: "Address added!" });
        onSuccess?.();
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed to add address", variant: "destructive" }),
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName || !form.phone || !form.addressLine1 || !form.city || !form.state || !form.pincode) {
      toast({ title: "Fill all required fields", variant: "destructive" });
      return;
    }
    mutate({ data: { ...form, addressLine2: form.addressLine2 || undefined } });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 p-4 border rounded-lg bg-muted/30">
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Full Name *</Label><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full name" /></div>
        <div><Label>Phone *</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit phone" /></div>
      </div>
      <div><Label>Address Line 1 *</Label><Input value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} placeholder="House / Flat / Block No." /></div>
      <div><Label>Address Line 2</Label><Input value={form.addressLine2} onChange={(e) => setForm({ ...form, addressLine2: e.target.value })} placeholder="Street, Locality (optional)" /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><Label>City *</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" /></div>
        <div><Label>State *</Label><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State" /></div>
        <div><Label>Pincode *</Label><Input value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} placeholder="6-digit" /></div>
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="default" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="rounded" />
        <Label htmlFor="default">Set as default address</Label>
      </div>
      <Button type="submit" disabled={isPending} className="w-full">{isPending ? "Saving..." : "Save Address"}</Button>
    </form>
  );
}
