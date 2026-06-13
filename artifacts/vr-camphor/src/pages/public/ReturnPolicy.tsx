import { PublicLayout } from "@/components/layout/PublicLayout";
import { Link } from "wouter";
import { RefreshCcw } from "lucide-react";

export default function ReturnPolicy() {
  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <div className="flex items-center gap-3 mb-2">
          <RefreshCcw className="h-7 w-7 text-primary" />
          <h1 className="text-3xl font-serif font-bold text-primary">Return & Exchange Policy</h1>
        </div>
        <p className="text-muted-foreground mb-8">Last updated: January 2025</p>
        <div className="space-y-6 text-foreground">
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800 font-medium">✅ We offer hassle-free returns within 7 days of delivery.</p>
          </div>
          <section>
            <h2 className="text-xl font-semibold mb-3">Eligible Returns</h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>Damaged or defective products received</li>
              <li>Wrong item delivered</li>
              <li>Item significantly different from description</li>
              <li>Incomplete order (missing items)</li>
            </ul>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">Non-Returnable Items</h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground">
              <li>Fresh flower garlands and perishable items</li>
              <li>Items used or altered after delivery</li>
              <li>Items without original packaging</li>
              <li>Items damaged due to customer mishandling</li>
            </ul>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">How to Request a Return</h2>
            <ol className="list-decimal pl-5 space-y-2 text-muted-foreground">
              <li>Log in to your account</li>
              <li>Go to My Orders and select the order</li>
              <li>Click "Request Return" and provide reason</li>
              <li>Our team will review within 24 hours</li>
              <li>If approved, a delivery partner will pick up the item</li>
              <li>Refund/replacement processed within 3-5 business days</li>
            </ol>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">Exchange Policy</h2>
            <p className="text-muted-foreground leading-relaxed">We offer exchanges for different sizes or colors (subject to availability). The exchange process follows the same steps as returns. No additional charges for exchanges due to our error.</p>
          </section>
          <section>
            <h2 className="text-xl font-semibold mb-3">Refunds</h2>
            <p className="text-muted-foreground leading-relaxed">Since all payments are Cash on Delivery, refunds are not applicable in the traditional sense. For damaged or wrong items, we offer a replacement at no cost or credit towards your next order.</p>
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
