import { PublicLayout } from "@/components/layout/PublicLayout";

export default function Terms() {
  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <h1 className="text-3xl font-serif font-bold text-primary mb-2">Terms and Conditions</h1>
        <p className="text-muted-foreground mb-8">Last updated: January 2025</p>
        <div className="prose prose-sm max-w-none space-y-6 text-foreground">
          <section>
            <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground leading-relaxed">By accessing and using the VR Camphor Garland Works website, you accept and agree to be bound by the terms and provision of this agreement. If you do not agree to abide by the above, please do not use this service.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">2. Products and Services</h2>
            <p className="text-muted-foreground leading-relaxed">VR Camphor Garland Works sells traditional Indian wedding ornaments, camphor garlands, pooja items, and related accessories. All products are handcrafted and may have slight variations from the displayed images. We reserve the right to modify or discontinue any product without notice.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">3. Orders and Payment</h2>
            <p className="text-muted-foreground leading-relaxed">We accept Cash on Delivery (COD) as the only payment method. By placing an order, you confirm your intent to pay the full amount upon delivery. Orders once placed cannot be cancelled except as per our Return Policy. We reserve the right to cancel any order in case of stock unavailability.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">4. Pricing</h2>
            <p className="text-muted-foreground leading-relaxed">All prices are in Indian Rupees (₹) and include applicable taxes. Prices are subject to change without notice. Special wholesale pricing is available to approved wholesale members only and may not be shared with third parties.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">5. Wholesale Membership</h2>
            <p className="text-muted-foreground leading-relaxed">Wholesale membership is subject to approval by our team. A unique token is issued upon application. Wholesale credentials are personal and must not be shared. We reserve the right to revoke wholesale access for misuse.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">6. Limitation of Liability</h2>
            <p className="text-muted-foreground leading-relaxed">VR Camphor Garland Works shall not be liable for any indirect, incidental, special, or consequential damages arising from the use of our products or services. Our maximum liability shall not exceed the value of the order in question.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">7. Governing Law</h2>
            <p className="text-muted-foreground leading-relaxed">These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in Tamil Nadu, India.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">8. Contact</h2>
            <p className="text-muted-foreground leading-relaxed">For questions about these terms, please contact us through our <a href="/contact" className="text-primary underline">Contact page</a>.</p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
