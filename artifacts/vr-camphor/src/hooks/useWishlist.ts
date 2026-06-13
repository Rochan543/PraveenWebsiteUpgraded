import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

const BASE = () => {
  const b = import.meta.env.BASE_URL || "/";
  return b.endsWith("/") ? b.slice(0, -1) : b;
};

export function useWishlist() {
  const { isAuthenticated, token } = useAuth() as any;
  const queryClient = useQueryClient();

  const { data: likedIds = [] } = useQuery<number[]>({
    queryKey: ["likes"],
    enabled: isAuthenticated,
    queryFn: async () => {
      const r = await fetch(`${BASE()}/api/likes`, { headers: { Authorization: `Bearer ${token}` } });
      if (!r.ok) return [];
      return r.json();
    },
    staleTime: 30000,
  });

  const likeMutation = useMutation({
    mutationFn: async (productId: number) => {
      const r = await fetch(`${BASE()}/api/likes/${productId}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      return r.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["likes"] }),
  });

  const unlikeMutation = useMutation({
    mutationFn: async (productId: number) => {
      const r = await fetch(`${BASE()}/api/likes/${productId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      return r.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["likes"] }),
  });

  const toggle = useCallback((productId: number) => {
    if (!isAuthenticated) { toast({ title: "Please login to add to wishlist" }); return; }
    const isLiked = (likedIds as number[]).includes(productId);
    if (isLiked) {
      unlikeMutation.mutate(productId, {
        onSuccess: () => toast({ title: "Removed from wishlist" }),
      });
    } else {
      likeMutation.mutate(productId, {
        onSuccess: () => toast({ title: "Added to wishlist ❤️" }),
      });
    }
  }, [isAuthenticated, likedIds, likeMutation, unlikeMutation]);

  return {
    likedIds: likedIds as number[],
    isLiked: (id: number) => (likedIds as number[]).includes(id),
    toggle,
  };
}
