import React, { createContext, useContext, useEffect, useState } from "react";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import type { UserProfile } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  login: (token: string, userData?: any) => void;
  logout: () => void;
  isAdmin: boolean;
  isUser: boolean;
  isWholesale: boolean;
  isDelivery: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => {
    return typeof window !== "undefined" ? localStorage.getItem("vr_token") : null;
  });

  const { data: user, isLoading } = useGetMe({
    query: {
      enabled: !!token,
      queryKey: getGetMeQueryKey(),
      retry: false,
    },
  });

  // When token is removed, clear user data immediately
  useEffect(() => {
    if (!token) {
      queryClient.setQueryData(getGetMeQueryKey(), null);
    }
  }, [token, queryClient]);

  const login = (newToken: string, userData?: any) => {
    localStorage.setItem("vr_token", newToken);
    // Immediately set user data in cache so ProtectedRoute doesn't redirect
    if (userData) {
      queryClient.setQueryData(getGetMeQueryKey(), userData);
    }
    setToken(newToken);
    // Refetch in background to ensure data is fresh
    queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
  };

  const logout = () => {
    localStorage.removeItem("vr_token");
    setToken(null);
    queryClient.setQueryData(getGetMeQueryKey(), null);
    queryClient.clear();
  };

  const role = user?.role || null;

  return (
    <AuthContext.Provider
      value={{
        user: user || null,
        token,
        login,
        logout,
        isAdmin: role === "admin",
        isUser: role === "user",
        isWholesale: role === "wholesale",
        isDelivery: role === "delivery_partner",
        isAuthenticated: !!user,
        isLoading: !!token && isLoading && !user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
