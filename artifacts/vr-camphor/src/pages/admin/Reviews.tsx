import { AdminLayout } from "@/components/layout/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { CheckCircle, XCircle, Eye, EyeOff, Star, Trash2, MessageSquare } from "lucide-react";

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

function StarRow({ value }: { value: number }) {
  return (
    <div className="flex gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`h-3.5 w-3.5 ${i <= value ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/20"}`} />
      ))}
    </div>
  );
}

export default function AdminReviews() {
  const queryClient = useQueryClient();
  const { token } = useAuth() as any;

  const { data: reviews, isLoading } = useQuery<any[]>({
    queryKey: ["admin-reviews"],
    queryFn: async () => {
      const r = await fetch(`${BASE()}/api/admin/reviews`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return r.json();
    },
    staleTime: 30000,
  });

  const { mutate: updateReview } = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Record<string, any> }) => {
      const r = await fetch(`${BASE()}/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(data),
      });
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast({ title: "Review updated" });
    },
    onError: () => toast({ title: "Error updating review", variant: "destructive" }),
  });

  const { mutate: deleteReview } = useMutation({
    mutationFn: async (id: number) => {
      await fetch(`${BASE()}/api/admin/reviews/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      toast({ title: "Review deleted" });
    },
  });

  const pending = reviews?.filter(r => !r.isApproved) ?? [];
  const approved = reviews?.filter(r => r.isApproved) ?? [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Review Moderation</h1>
          <div className="flex gap-2 text-sm text-muted-foreground">
            <span className="bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-medium">{pending.length} pending</span>
            <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">{approved.length} approved</span>
          </div>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : reviews?.length === 0 ? (
          <div className="text-center py-16">
            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No reviews yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {[...pending, ...approved].map((r) => (
              <Card key={r.id} className={`transition-opacity ${!r.isVisible ? "opacity-60" : ""}`}>
                <CardContent className="pt-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <StarRow value={Math.round(r.rating)} />
                        {r.title && <span className="font-semibold text-sm">{r.title}</span>}
                        {!r.isApproved && (
                          <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">Pending</span>
                        )}
                        {r.isApproved && (
                          <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Approved</span>
                        )}
                        {r.isTestimonial && (
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">⭐ Testimonial</span>
                        )}
                        {r.isVerifiedPurchase && (
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">✓ Verified</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">
                        by {r.userName ?? "Customer"} · Product #{r.productId} · {new Date(r.createdAt).toLocaleDateString("en-IN")}
                      </p>
                      {r.body && <p className="text-sm text-muted-foreground">{r.body}</p>}
                      {r.images?.length > 0 && (
                        <div className="flex gap-1.5 mt-2">
                          {r.images.map((img: string, i: number) => (
                            <a key={i} href={img} target="_blank" rel="noopener noreferrer">
                              <img src={img} alt="" className="h-12 w-12 rounded-lg object-cover border" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap sm:flex-col gap-1.5 shrink-0">
                      {!r.isApproved ? (
                        <Button size="sm" className="bg-green-600 hover:bg-green-700 h-7 text-xs"
                          onClick={() => updateReview({ id: r.id, data: { isApproved: true } })}>
                          <CheckCircle className="h-3.5 w-3.5 mr-1" />Approve
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="text-destructive border-destructive h-7 text-xs"
                          onClick={() => updateReview({ id: r.id, data: { isApproved: false } })}>
                          <XCircle className="h-3.5 w-3.5 mr-1" />Unapprove
                        </Button>
                      )}

                      <Button size="sm" variant="outline" className="h-7 text-xs"
                        onClick={() => updateReview({ id: r.id, data: { isVisible: !r.isVisible } })}>
                        {r.isVisible ? <><EyeOff className="h-3.5 w-3.5 mr-1" />Hide</> : <><Eye className="h-3.5 w-3.5 mr-1" />Show</>}
                      </Button>

                      <Button size="sm" variant={r.isTestimonial ? "default" : "outline"} className="h-7 text-xs"
                        onClick={() => updateReview({ id: r.id, data: { isTestimonial: !r.isTestimonial } })}>
                        <Star className="h-3.5 w-3.5 mr-1" />{r.isTestimonial ? "Remove" : "Testimonial"}
                      </Button>

                      <Button size="sm" variant="ghost" className="text-destructive h-7 text-xs"
                        onClick={() => { if (confirm("Delete this review?")) deleteReview(r.id); }}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
