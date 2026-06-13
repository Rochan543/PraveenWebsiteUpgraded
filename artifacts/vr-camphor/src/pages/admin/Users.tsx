import { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useListUsers, useDeleteUser, useResetUserPassword, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Trash2, UserCircle, KeyRound } from "lucide-react";

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [resetDialog, setResetDialog] = useState<{ userId: number; name: string } | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const { data, isLoading } = useListUsers({ role: roleFilter || undefined });
  const { mutate: deleteUser } = useDeleteUser({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
        toast({ title: "User deleted" });
      },
    },
  });
  const { mutate: resetPassword, isPending: resetting } = useResetUserPassword({
    mutation: {
      onSuccess: () => {
        toast({ title: "Password reset successfully!" });
        setResetDialog(null);
        setNewPassword("");
      },
      onError: (e: any) => toast({ title: "Error", description: e?.response?.data?.error || "Failed", variant: "destructive" }),
    },
  });

  const ROLE_COLORS: Record<string, string> = {
    user: "bg-blue-100 text-blue-700",
    wholesale: "bg-orange-100 text-orange-700",
    admin: "bg-red-100 text-red-700",
    delivery_partner: "bg-green-100 text-green-700",
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Users</h1>

        <div className="flex gap-3">
          <select className="border rounded-md px-3 py-2 text-sm bg-background" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All Roles</option>
            <option value="user">User</option>
            <option value="wholesale">Wholesale</option>
            <option value="delivery_partner">Delivery Partner</option>
          </select>
        </div>

        {isLoading ? (
          <div className="text-center py-8">Loading...</div>
        ) : (
          <div className="rounded-md border bg-card overflow-auto">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/50">
                <tr>
                  <th className="p-3 text-left font-medium">User</th>
                  <th className="p-3 text-left font-medium">Phone</th>
                  <th className="p-3 text-left font-medium">Role</th>
                  <th className="p-3 text-left font-medium">Business</th>
                  <th className="p-3 text-left font-medium">Joined</th>
                  <th className="p-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data?.users?.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/30">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        {u.profileImage ? <img src={u.profileImage} alt={u.name} className="h-8 w-8 rounded-full object-cover" /> : <UserCircle className="h-8 w-8 text-muted-foreground" />}
                        <div>
                          <p className="font-medium">{u.name}</p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-muted-foreground">{u.phone || "—"}</td>
                    <td className="p-3"><span className={`text-xs font-medium px-2 py-1 rounded-full ${ROLE_COLORS[u.role] ?? "bg-gray-100 text-gray-700"}`}>{u.role}</span></td>
                    <td className="p-3 text-sm text-muted-foreground">{u.businessName || "—"}</td>
                    <td className="p-3 text-muted-foreground">{new Date(u.createdAt ?? "").toLocaleDateString("en-IN")}</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-muted-foreground hover:text-primary"
                          onClick={() => { setResetDialog({ userId: u.id, name: u.name }); setNewPassword(""); }}
                          title="Reset Password"
                        >
                          <KeyRound className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          onClick={() => { if (confirm(`Delete user ${u.name}?`)) deleteUser({ id: u.id }); }}
                          title="Delete User"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data?.users?.length === 0 && <div className="text-center py-8 text-muted-foreground">No users found</div>}
          </div>
        )}
      </div>

      {/* Password Reset Dialog */}
      <Dialog open={!!resetDialog} onOpenChange={(open) => { if (!open) setResetDialog(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Reset Password
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Setting new password for <span className="font-medium text-foreground">{resetDialog?.name}</span>
            </p>
            <div>
              <Label>New Password *</Label>
              <Input
                type="text"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="mt-1"
              />
            </div>
            <div className="flex gap-2">
              <Button
                className="flex-1"
                disabled={resetting || !newPassword.trim() || newPassword.length < 6}
                onClick={() => resetPassword({ data: { userId: resetDialog!.userId, newPassword } })}
              >
                {resetting ? "Resetting..." : "Reset Password"}
              </Button>
              <Button variant="outline" onClick={() => setResetDialog(null)}>Cancel</Button>
            </div>
            {newPassword.length > 0 && newPassword.length < 6 && (
              <p className="text-xs text-destructive">Password must be at least 6 characters</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
