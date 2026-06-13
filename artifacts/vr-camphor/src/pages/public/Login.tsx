import { useState } from "react";
import { useLocation } from "wouter";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useLoginUser, useLoginWholesale } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(1, { message: "Password is required" }),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { login, user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("user");

  const loginUser = useLoginUser();
  const loginWholesale = useLoginWholesale();

  if (isAuthenticated && user) {
    switch (user.role) {
      case "admin": setLocation("/admin/dashboard"); break;
      case "wholesale": setLocation("/wholesale/dashboard"); break;
      case "delivery_partner": setLocation("/delivery/dashboard"); break;
      default: setLocation("/user/dashboard"); break;
    }
    return null;
  }

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const isLoading = loginUser.isPending || loginWholesale.isPending;

  function onSubmit(values: z.infer<typeof loginSchema>) {
    const handleSuccess = (res: any) => {
      login(res.token, res.user);
      toast({ title: "Welcome back!", description: "You have successfully logged in." });
      switch (res.user.role) {
        case "wholesale": setLocation("/wholesale/dashboard"); break;
        default: setLocation("/user/dashboard"); break;
      }
    };

    const handleError = (error: any) => {
      toast({ variant: "destructive", title: "Login Failed", description: error?.response?.data?.error || "Invalid credentials. Please try again." });
    };

    if (activeTab === "wholesale") {
      loginWholesale.mutate({ data: values }, { onSuccess: handleSuccess, onError: handleError });
    } else {
      loginUser.mutate({ data: values }, { onSuccess: handleSuccess, onError: handleError });
    }
  }

  return (
    <PublicLayout>
      <div className="container mx-auto flex max-w-[400px] flex-col justify-center space-y-6 py-12 px-4">
        <div className="flex flex-col space-y-2 text-center">
          <h1 className="text-3xl font-serif font-bold text-primary">Welcome Back</h1>
          <p className="text-sm text-muted-foreground">Sign in to your account</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-muted mb-4 h-auto p-1">
            <TabsTrigger value="user" className="text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Customer</TabsTrigger>
            <TabsTrigger value="wholesale" className="text-xs py-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Wholesale (B2B)</TabsTrigger>
          </TabsList>

          <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your email" type="email" autoComplete="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your password" type="password" autoComplete="current-password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-6" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Sign In
                </Button>
              </form>
            </Form>

            {activeTab === "user" && (
              <div className="mt-6 text-center text-sm">
                Don't have an account?{" "}
                <Button variant="link" className="p-0 text-primary font-bold hover:underline" onClick={() => setLocation("/register")}>
                  Register here
                </Button>
              </div>
            )}

            {activeTab === "wholesale" && (
              <div className="mt-6 text-center text-sm">
                Want wholesale access?{" "}
                <Button variant="link" className="p-0 text-accent font-bold hover:underline" onClick={() => setLocation("/wholesale-apply")}>
                  Apply for Wholesale
                </Button>
              </div>
            )}
          </div>
        </Tabs>
      </div>
    </PublicLayout>
  );
}
