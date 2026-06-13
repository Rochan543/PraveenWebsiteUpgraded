import { PublicLayout } from "@/components/layout/PublicLayout";
import { Truck } from "lucide-react";

export default function ShippingPolicy() {
  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <div className="flex items-center gap-3 mb-2">
          <Truck className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-serif font-bold text-primary">Shipping Policy</h1>
        </div>
        <p className="text-muted-foreground mb-8">Last updated: January 2025</p>
        <div className="space-y-6 text-foreground">
          <div className="grid sm:grid-cols-3 gap-4 mb-8">
            {[
              { title: "Free Shipping", subtitle: "On orders above ₹1000" },
              { title: "2-5 Days", subtitle: "Standard delivery time" },
              { title: "COD Only", subtitle: "Pay upon delivery" },
            ].map(({ title, subtitle }) => (
              <div key={title} className="text-center p-4 bg-primary/5 rounded-lg border border-primary/10">
                <p className="font-bold text-primary">{title}</p>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
              </div>
            ))}
          </div>
          <section>
            <h2 className="text-xl font-semibold mb-3">Delivery Areas</h2>
            <p className="text-muted-foreground leading-relaxed">We currently deliver across India. Delivery availability and timeline may vary by pincode. Enter your pincode during checkout to confirm delivery availability.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">Shipping Charges</h2>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left p-3 font-medium">Order Value</th>
                    <th className="text-left p-3 font-medium">Shipping Charge</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  <tr><td className="p-3 text-muted-foreground">Below ₹500</td><td className="p-3 font-medium">₹60</td></tr>
                  <tr><td className="p-3 text-muted-foreground">₹500 - ₹999</td><td className="p-3 font-medium">₹40</td></tr>
                  <tr><td className="p-3 text-muted-foreground">₹1000 and above</td><td className="p-3 font-medium text-green-600">FREE</td></tr>
                </tbody>
              </table>
            </div>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">Delivery Timeline</h2>
            <div className="space-y-3 text-muted-foreground">
              <p><strong className="text-foreground">Metro Cities:</strong> 2-3 business days</p>
              <p><strong className="text-foreground">Tier 2 Cities:</strong> 3-4 business days</p>
              <p><strong className="text-foreground">Rural Areas:</strong> 4-6 business days</p>
              <p className="text-sm italic">Note: Delivery times may be longer during festivals, extreme weather, or public holidays.</p>
            </div>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">Order Tracking</h2>
            <p className="text-muted-foreground leading-relaxed">Once your order is dispatched, you can track it in real-time through your account's order history. You will see updates for each stage: Confirmed → Packed → Out for Delivery → Delivered.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">Failed Delivery</h2>
            <p className="text-muted-foreground leading-relaxed">If delivery fails due to an incorrect address or unavailability, we will attempt re-delivery once. After two failed attempts, the order will be returned to us. You can then place a new order with the correct address.</p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
