import { useState } from "react";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { ChevronDown } from "lucide-react";
import { Link } from "wouter";

const FAQS = [
  {
    q: "What products does VR Camphor Garland Works sell?",
    a: "We specialize in traditional Indian wedding ornaments including camphor garlands, wedding garlands, pooja ornaments, decoration items, and marriage accessories. All products are handcrafted with traditional techniques.",
  },
  {
    q: "What payment methods do you accept?",
    a: "We exclusively accept Cash on Delivery (COD). You pay the full amount when our delivery partner delivers the order to your doorstep. No advance payment is required.",
  },
  {
    q: "How long does delivery take?",
    a: "Delivery typically takes 2-5 business days depending on your location. Metro cities get faster delivery (2-3 days), while rural areas may take 4-6 days.",
  },
  {
    q: "Is there free shipping?",
    a: "Yes! Orders above ₹1000 qualify for free shipping. Below that, a nominal fee of ₹40-₹60 applies based on order value.",
  },
  {
    q: "How do I track my order?",
    a: "After logging in, go to My Orders and click on your order. You'll see a live tracking timeline showing Confirmed, Packed, Out for Delivery, and Delivered stages.",
  },
  {
    q: "Can I return a product?",
    a: "Yes, we accept returns within 7 days for damaged, wrong, or defective items. Perishable items like fresh flower garlands cannot be returned. Visit your order details page to raise a return request.",
  },
  {
    q: "How do I apply for wholesale membership?",
    a: "Click 'Wholesale' in the navigation and fill out the application form. You'll receive a unique token upon submission. Our team reviews applications and provides login credentials to approved members.",
  },
  {
    q: "What is the benefit of wholesale membership?",
    a: "Wholesale members get access to special bulk pricing, a dedicated product catalog, priority support, and the ability to place large orders at discounted rates.",
  },
  {
    q: "Can I speak to someone from support?",
    a: "Yes! Use the chat widget (bottom-right corner when logged in) to chat directly with our admin team. We typically respond within a few minutes during business hours.",
  },
  {
    q: "How do I change my password?",
    a: "Go to My Profile (after logging in) and scroll to the Security section. Enter your current password and the new password to update it.",
  },
  {
    q: "Are the products in photos exactly what I'll receive?",
    a: "We strive to display products accurately. Since items are handcrafted, minor variations in color or size are natural. If you receive something significantly different, we'll arrange a replacement.",
  },
  {
    q: "Do you offer customization?",
    a: "For custom orders or bulk requests, please contact us through the Contact page or the chat widget. We accommodate special requests for wedding and event orders.",
  },
];

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-border last:border-0">
      <button
        className="w-full flex items-start justify-between gap-4 py-4 text-left hover:text-primary transition-colors"
        onClick={() => setOpen(!open)}
      >
        <span className="font-medium text-sm sm:text-base pr-4">{q}</span>
        <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground mt-0.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <p className="text-muted-foreground text-sm pb-4 leading-relaxed">{a}</p>
      )}
    </div>
  );
}

export default function FAQ() {
  return (
    <PublicLayout>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <h1 className="text-3xl font-serif font-bold text-primary mb-2">Frequently Asked Questions</h1>
        <p className="text-muted-foreground mb-8">Find answers to the most common questions about our products and services.</p>

        <div className="bg-card border border-border rounded-xl divide-y divide-border overflow-hidden mb-8">
          {FAQS.map((faq) => (
            <div key={faq.q} className="px-6">
              <FAQItem q={faq.q} a={faq.a} />
            </div>
          ))}
        </div>

        <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 text-center">
          <h3 className="font-semibold mb-2">Still have questions?</h3>
          <p className="text-muted-foreground text-sm mb-4">We're happy to help. Get in touch with our team.</p>
          <Link href="/contact">
            <button className="bg-primary text-primary-foreground px-6 py-2 rounded-lg font-medium hover:bg-primary/90 transition-colors text-sm">
              Contact Us
            </button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
