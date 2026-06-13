import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Star, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

interface ReviewsProps {
  productId: number;
  orderId?: number;
  showAddReview?: boolean;
}

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          disabled={!onChange}
          className="p-0.5"
          onClick={() => onChange?.(i)}
          onMouseEnter={() => onChange && setHover(i)}
          onMouseLeave={() => onChange && setHover(0)}
        >
          <Star
            className={`h-5 w-5 transition-colors ${(hover || value) >= i ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
          />
        </button>
      ))}
    </div>
  );
}

export function ProductReviews({ productId, orderId, showAddReview }: ReviewsProps) {
  const { isAuthenticated, token } = useAuth() as any;
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [uploading, setUploading] = useState(false);
  const [reviewImages, setReviewImages] = useState<string[]>([]);

  const { data } = useQuery<{ reviews: any[]; averageRating: number | null; reviewCount: number }>({
    queryKey: ["reviews", productId],
    queryFn: async () => {
      const r = await fetch(`${BASE()}/api/products/${productId}/reviews`);
      return r.json();
    },
  });

  const { mutate: submitReview, isPending } = useMutation({
    mutationFn: async () => {
      const r = await fetch(`${BASE()}/api/products/${productId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ rating, title, body, images: reviewImages, orderId }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error); }
      return r.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews", productId] });
      toast({ title: "Review submitted! It will appear after approval." });
      setShowForm(false); setRating(5); setTitle(""); setBody(""); setReviewImages([]);
    },
    onError: (e: any) => toast({ title: e.message || "Failed to submit review", variant: "destructive" }),
  });

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append("files", f));
      const r = await fetch(`${BASE()}/api/uploads`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
      const { urls } = await r.json();
      setReviewImages((prev) => [...prev, ...urls]);
    } finally {
      setUploading(false);
    }
  }

  const reviews = data?.reviews ?? [];
  const avg = data?.averageRating;
  const count = data?.reviewCount ?? 0;

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="flex items-center gap-3">
        <div className="text-center">
          <p className="text-3xl font-bold text-primary">{avg ? avg.toFixed(1) : "—"}</p>
          <StarRating value={Math.round(avg ?? 0)} />
          <p className="text-xs text-muted-foreground mt-0.5">{count} review{count !== 1 ? "s" : ""}</p>
        </div>
      </div>

      {/* Add review button */}
      {showAddReview && isAuthenticated && !showForm && (
        <Button variant="outline" size="sm" onClick={() => setShowForm(true)}>
          <Star className="h-4 w-4 mr-1" /> Write a Review
        </Button>
      )}

      {/* Review form */}
      {showForm && (
        <div className="border rounded-xl p-4 space-y-3 bg-card">
          <h4 className="font-semibold text-sm">Your Review</h4>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Rating *</p>
            <StarRating value={rating} onChange={setRating} />
          </div>
          <div>
            <Input placeholder="Review title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <Textarea placeholder="Share your experience..." value={body} onChange={(e) => setBody(e.target.value)} rows={3} />
          </div>
          <div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors">
              <Upload className="h-4 w-4" />
              {uploading ? "Uploading..." : "Add Photos"}
              <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} disabled={uploading} />
            </label>
            {reviewImages.length > 0 && (
              <div className="flex gap-2 mt-2">
                {reviewImages.map((img, i) => (
                  <div key={i} className="relative h-14 w-14 rounded-lg overflow-hidden border">
                    <img src={img} alt="" className="h-full w-full object-cover" />
                    <button className="absolute top-0 right-0 bg-black/60 text-white rounded-full p-0.5" onClick={() => setReviewImages((prev) => prev.filter((_, j) => j !== i))}>
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => submitReview()} disabled={isPending || !rating}>
              {isPending ? "Submitting..." : "Submit Review"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {/* Reviews list */}
      {reviews.length > 0 ? (
        <div className="space-y-3">
          {reviews.map((r: any) => (
            <div key={r.id} className="border rounded-xl p-4 bg-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <StarRating value={Math.round(r.rating)} />
                    <span className="text-sm font-medium">{r.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">by {r.userName ?? "Customer"} · {new Date(r.createdAt).toLocaleDateString("en-IN")}</p>
                  {r.body && <p className="text-sm text-muted-foreground">{r.body}</p>}
                </div>
              </div>
              {r.images?.length > 0 && (
                <div className="flex gap-2 mt-2">
                  {r.images.map((img: string, i: number) => (
                    <img key={i} src={img} alt="" className="h-14 w-14 rounded-lg object-cover border" />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-4">No reviews yet. Be the first to review!</p>
      )}
    </div>
  );
}
