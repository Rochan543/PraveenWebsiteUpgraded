import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useListWholesaleApplications, useApproveWholesaleApplication, useRejectWholesaleApplication, getListWholesaleApplicationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CheckCircle, XCircle } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-700",
  approved: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

export default function AdminWholesaleApplications() {
  const queryClient = useQueryClient();
  const [approveForm, setApproveForm] = useState<{ appId: number; generatedEmail: string; generatedPassword: string } | null>(null);

  const { data: apps, isLoading } = useListWholesaleApplications();
  const { mutate: approve, isPending: approving } = useApproveWholesaleApplication({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListWholesaleApplicationsQueryKey() });
        toast({ title: "Application approved! Wholesale account created." });
        setApproveForm(null);
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });
  const { mutate: reject } = useRejectWholesaleApplication({
    mutation: {
      onSuccess: () => { queryClient.invalidateQueries({ queryKey: getListWholesaleApplicationsQueryKey() }); toast({ title: "Application rejected" }); },
    },
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Wholesale Applications</h1>

        {approveForm && (
          <Card className="border-primary">
            <CardHeader><CardTitle>Approve Application — Create Wholesale Account</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div><Label>Generated Email *</Label><Input value={approveForm.generatedEmail} onChange={(e) => setApproveForm({ ...approveForm, generatedEmail: e.target.value })} placeholder="wholesale@example.com" /></div>
                <div><Label>Generated Password *</Label><Input type="text" value={approveForm.generatedPassword} onChange={(e) => setApproveForm({ ...approveForm, generatedPassword: e.target.value })} placeholder="Temporary password" /></div>
                <div className="flex gap-3">
                  <Button onClick={() => approve({ id: approveForm.appId, data: { generatedEmail: approveForm.generatedEmail, generatedPassword: approveForm.generatedPassword } })} disabled={approving || !approveForm.generatedEmail || !approveForm.generatedPassword}>
                    {approving ? "Approving..." : "Confirm Approval"}
                  </Button>
                  <Button variant="outline" onClick={() => setApproveForm(null)}>Cancel</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <div className="text-center py-8">Loading...</div>
        ) : (
          <div className="space-y-4">
            {apps?.map((app) => (
              <Card key={app.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{app.businessName}</h3>
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[app.status]}`}>{app.status}</span>
                      </div>
                      <p className="text-sm"><span className="font-medium">Applicant:</span> {app.applicantName}</p>
                      <p className="text-sm"><span className="font-medium">Email:</span> {app.email}</p>
                      <p className="text-sm"><span className="font-medium">Phone:</span> {app.phone}</p>
                      {app.businessDescription && <p className="text-sm text-muted-foreground mt-2">{app.businessDescription}</p>}
                      {app.generatedEmail && <p className="text-sm mt-2"><span className="font-medium">Login Email:</span> <span className="text-primary">{app.generatedEmail}</span></p>}
                      <p className="text-xs text-muted-foreground mt-2">{new Date(app.createdAt ?? "").toLocaleDateString("en-IN")}</p>
                    </div>
                    {app.status === "pending" && (
                      <div className="flex flex-col gap-2">
                        <Button size="sm" onClick={() => setApproveForm({ appId: app.id, generatedEmail: `wholesale.${app.businessName.toLowerCase().replace(/\s+/g, ".")}@vrcamphor.com`, generatedPassword: "Welcome@123" })}>
                          <CheckCircle className="h-4 w-4 mr-1" />Approve
                        </Button>
                        <Button size="sm" variant="outline" className="text-destructive border-destructive" onClick={() => { if (confirm("Reject this application?")) reject({ id: app.id }); }}>
                          <XCircle className="h-4 w-4 mr-1" />Reject
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
            {apps?.length === 0 && <div className="text-center py-16 text-muted-foreground">No applications yet</div>}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
