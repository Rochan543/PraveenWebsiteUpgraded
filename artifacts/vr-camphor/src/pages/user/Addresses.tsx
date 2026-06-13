import { useState } from "react";
import { UserLayout } from "@/components/layout/UserLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useListAddresses, useDeleteAddress, getListAddressesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { MapPin, Trash2, Plus } from "lucide-react";
import AddressForm from "@/components/AddressForm";

export default function UserAddresses() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);

  const { data: addresses, isLoading } = useListAddresses();
  const { mutate: deleteAddress } = useDeleteAddress({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAddressesQueryKey() });
        toast({ title: "Address deleted" });
      },
      onError: () => toast({ title: "Error deleting address", variant: "destructive" }),
    },
  });

  return (
    <UserLayout title="Addresses">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold hidden md:block">Delivery Addresses</h1>
          <Button size="sm" onClick={() => setShowForm((p) => !p)}>
            <Plus className="h-4 w-4 mr-1" />{showForm ? "Cancel" : "Add Address"}
          </Button>
        </div>

        {showForm && (
          <AddressForm onSuccess={() => setShowForm(false)} />
        )}

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : addresses?.length === 0 ? (
          <div className="text-center py-16">
            <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-medium">No addresses saved</p>
            <p className="text-sm text-muted-foreground mt-1">Add a delivery address to start ordering</p>
          </div>
        ) : (
          <div className="space-y-4">
            {addresses?.map((addr) => (
              <Card key={addr.id} className={addr.isDefault ? "border-primary" : ""}>
                <CardContent className="pt-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{addr.fullName}</p>
                        {addr.isDefault && <span className="text-xs bg-primary text-primary-foreground px-2 py-0.5 rounded">Default</span>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{addr.addressLine1}{addr.addressLine2 ? `, ${addr.addressLine2}` : ""}</p>
                      <p className="text-sm text-muted-foreground">{addr.city}, {addr.state} - {addr.pincode}</p>
                      <p className="text-sm text-muted-foreground">📞 {addr.phone}</p>
                    </div>
                    <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => { if (confirm("Delete this address?")) deleteAddress({ id: addr.id }); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
