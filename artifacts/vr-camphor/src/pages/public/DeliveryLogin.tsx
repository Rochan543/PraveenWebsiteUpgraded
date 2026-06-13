import { useState } from "react";
import { useLocation } from "wouter";
import { useLoginDelivery } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Truck } from "lucide-react";

export default function DeliveryLogin() {
  const [, setLocation] = useLocation();
  const { login } = useAuth();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { mutate: loginDelivery, isPending } = useLoginDelivery({
    mutation: {
      onSuccess: (res) => {
        login(res.token, res.user);
        toast({ title: "Welcome back!" });
        setLocation("/delivery/dashboard");
      },
      onError: (e: any) => {
        toast({ variant: "destructive", title: "Login Failed", description: e?.response?.data?.error || "Invalid credentials." });
      },
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    loginDelivery({ data: { email, password } });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="h-14 w-14 rounded-full bg-orange-500 flex items-center justify-center mx-auto mb-3">
            <Truck className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-serif font-bold text-primary">Delivery Partner Login</h1>
          <p className="text-sm text-muted-foreground mt-1">VR Camphor Garland Works</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="delivery@vrcamphor.com" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1" required />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1" required />
            </div>
            <Button type="submit" className="w-full bg-orange-500 hover:bg-orange-600 text-white" disabled={isPending}>
              {isPending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Signing in...</> : "Sign In"}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Delivery partner access only.
        </p>
      </div>
    </div>
  );
}
