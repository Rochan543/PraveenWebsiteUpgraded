import { Link, useLocation } from "wouter";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { useCreateWholesaleApplication } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Briefcase, CheckCircle2 } from "lucide-react";
import { useState } from "react";

const applicationSchema = z.object({
  businessName: z.string().min(2, { message: "Business name is required" }),
  applicantName: z.string().min(2, { message: "Your name is required" }),
  email: z.string().email({ message: "Invalid email address" }),
  phone: z.string().min(10, { message: "Phone number is required" }),
  businessDescription: z.string().optional(),
});

export default function WholesaleApply() {
  const { toast } = useToast();
  const apply = useCreateWholesaleApplication();
  const [successData, setSuccessData] = useState<{ token: string } | null>(null);

  const form = useForm<z.infer<typeof applicationSchema>>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      businessName: "",
      applicantName: "",
      email: "",
      phone: "",
      businessDescription: "",
    },
  });

  function onSubmit(values: z.infer<typeof applicationSchema>) {
    apply.mutate({ data: values }, {
      onSuccess: (data) => {
        setSuccessData({ token: data.token });
        toast({
          title: "Application Submitted",
          description: "We will review your application shortly.",
        });
      },
      onError: (err) => {
        toast({
          variant: "destructive",
          title: "Submission Failed",
          description: err.message || "Something went wrong. Please try again.",
        });
      }
    });
  }

  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-4xl mx-auto">
          {successData ? (
            <div className="bg-card border border-border rounded-2xl p-8 md:p-12 text-center shadow-lg">
              <div className="mx-auto w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-3xl font-serif font-bold text-foreground mb-4">Application Received!</h2>
              <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
                Thank you for your interest in partnering with VR Camphor Garland Works. Our team will review your details and contact you soon.
              </p>
              
              <div className="bg-muted p-6 rounded-xl border border-border inline-block max-w-md w-full">
                <p className="text-sm font-bold text-foreground mb-2 uppercase tracking-wider">Your Application Token</p>
                <div className="bg-background p-4 rounded-lg font-mono text-lg select-all border border-border text-primary break-all">
                  {successData.token}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Please save this token. You may need it for reference when communicating with our team.
                </p>
              </div>
              
              <div className="mt-10">
                <Link href="/" className="text-primary font-medium hover:underline">
                  &larr; Return to Home
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid md:grid-cols-5 gap-10 bg-card rounded-2xl overflow-hidden shadow-lg border border-border">
              <div className="md:col-span-2 bg-primary p-8 text-primary-foreground flex flex-col justify-between">
                <div>
                  <Briefcase className="w-12 h-12 mb-6 opacity-80" />
                  <h1 className="text-3xl font-serif font-bold mb-4 leading-tight">Partner With Us</h1>
                  <p className="text-primary-foreground/80 leading-relaxed mb-8">
                    Get access to exclusive bulk pricing, dedicated support, and priority fulfillment for your business needs.
                  </p>
                  
                  <ul className="space-y-4">
                    <li className="flex items-start gap-3">
                      <div className="mt-1 bg-accent/20 p-1 rounded-full text-accent"><CheckCircle2 className="w-4 h-4" /></div>
                      <span>Special wholesale pricing</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="mt-1 bg-accent/20 p-1 rounded-full text-accent"><CheckCircle2 className="w-4 h-4" /></div>
                      <span>Dedicated account manager</span>
                    </li>
                    <li className="flex items-start gap-3">
                      <div className="mt-1 bg-accent/20 p-1 rounded-full text-accent"><CheckCircle2 className="w-4 h-4" /></div>
                      <span>Priority bulk fulfillment</span>
                    </li>
                  </ul>
                </div>
                
                <div className="mt-12 text-sm text-primary-foreground/60 border-t border-primary-foreground/20 pt-6">
                  Approval typically takes 1-2 business days.
                </div>
              </div>
              
              <div className="md:col-span-3 p-8">
                <h2 className="text-2xl font-bold text-foreground mb-6">Business Details</h2>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <FormField
                      control={form.control}
                      name="businessName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business Name *</FormLabel>
                          <FormControl>
                            <Input placeholder="E.g. Royal Events Planners" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      <FormField
                        control={form.control}
                        name="applicantName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Your Name *</FormLabel>
                            <FormControl>
                              <Input placeholder="John Doe" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number *</FormLabel>
                            <FormControl>
                              <Input placeholder="+91 98765 43210" type="tel" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Business Email *</FormLabel>
                          <FormControl>
                            <Input placeholder="contact@business.com" type="email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="businessDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tell us about your business</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Are you an event planner, retailer, or temple trust?" 
                              className="resize-none h-24"
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <Button 
                      type="submit" 
                      className="w-full bg-primary text-primary-foreground hover:bg-primary/90 mt-4 h-12 text-lg" 
                      disabled={apply.isPending}
                    >
                      {apply.isPending && <Loader2 className="mr-2 h-5 w-5 animate-spin" />}
                      Submit Application
                    </Button>
                  </form>
                </Form>
              </div>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}