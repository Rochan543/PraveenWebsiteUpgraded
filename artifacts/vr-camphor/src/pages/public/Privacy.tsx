import { PublicLayout } from "@/components/layout/PublicLayout";

export default function Privacy() {
  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <h1 className="text-3xl font-serif font-bold text-primary mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: January 2025</p>
        <div className="space-y-6 text-foreground">
          <section>
            <h2 className="text-xl font-semibold mb-3">1. Information We Collect</h2>
            <p className="text-muted-foreground leading-relaxed">We collect information you provide directly to us, including name, email address, phone number, shipping address, and order history. We may also collect usage data when you browse our website, including pages visited and search queries.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li>To process and deliver your orders</li>
              <li>To communicate about your orders and account</li>
              <li>To provide customer support via chat</li>
              <li>To improve our products and services</li>
              <li>To send promotional messages (with your consent)</li>
            </ul>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">3. Location Data</h2>
            <p className="text-muted-foreground leading-relaxed">If you grant permission, we may collect your device location to improve delivery accuracy. You may revoke this permission at any time through your device settings. Location data is used solely for delivery purposes and is not shared with third parties.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">4. Data Security</h2>
            <p className="text-muted-foreground leading-relaxed">We implement appropriate security measures to protect your personal information. Passwords are encrypted using industry-standard hashing. We do not store payment information as all transactions are Cash on Delivery.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">5. Sharing Your Information</h2>
            <p className="text-muted-foreground leading-relaxed">We do not sell your personal data. We share information only with delivery partners for order fulfillment and with service providers who assist our operations. All third parties are bound by confidentiality agreements.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">6. Your Rights</h2>
            <p className="text-muted-foreground leading-relaxed">You have the right to access, correct, or delete your personal information. Contact us to exercise these rights. You may also opt out of promotional communications at any time.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">7. Contact Us</h2>
            <p className="text-muted-foreground leading-relaxed">For privacy concerns, please visit our <a href="/contact" className="text-primary underline">Contact page</a>.</p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
