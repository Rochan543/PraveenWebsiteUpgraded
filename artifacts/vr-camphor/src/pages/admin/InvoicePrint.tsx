import { useParams, useLocation } from "wouter";
import { useGetInvoice, useGenerateInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Printer, ArrowLeft, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { useEffect } from "react";

export default function InvoicePrint() {
  const { orderId } = useParams<{ orderId: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const oid = parseInt(orderId!, 10);

  const { data: invoice, isLoading, refetch } = useGetInvoice(oid, {
    query: { queryKey: getGetInvoiceQueryKey(oid), enabled: !!oid },
  });

  const { mutate: generate, isPending: generating } = useGenerateInvoice({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInvoiceQueryKey(oid) });
        refetch();
        toast({ title: "Invoice generated!" });
      },
    },
  });

  function handlePrint() {
    window.print();
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <p className="text-muted-foreground">Invoice not yet generated for this order.</p>
        <div className="flex gap-2">
          <Button onClick={() => generate({ orderId: oid })} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
            Generate Invoice
          </Button>
          <Button variant="outline" onClick={() => navigate(`/admin/orders/${oid}`)}>
            <ArrowLeft className="h-4 w-4 mr-2" />Back to Order
          </Button>
        </div>
      </div>
    );
  }

  const subtotal = invoice.items?.reduce((sum, i) => sum + ((i.discountPrice ?? i.price) * i.quantity), 0) ?? invoice.subtotal ?? 0;
  const discount = invoice.discount ?? 0;
  const total = invoice.total;

  return (
    <>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; }
          .invoice-container { box-shadow: none !important; border: none !important; }
        }
      `}</style>

      <div className="min-h-screen bg-gray-100 py-8 px-4">
        <div className="no-print flex gap-2 max-w-3xl mx-auto mb-4">
          <Button variant="outline" onClick={() => navigate(-1 as any)}>
            <ArrowLeft className="h-4 w-4 mr-2" />Back
          </Button>
          <Button onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" />Print Invoice
          </Button>
        </div>

        <div className="invoice-container max-w-3xl mx-auto bg-white shadow-md rounded-lg overflow-hidden">
          {/* Header */}
          <div className="bg-primary text-primary-foreground p-8">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-bold font-serif">VR Camphor Garland Works</h1>
                <p className="text-primary-foreground/80 text-sm mt-1">Traditional Indian Wedding Ornaments</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold">INVOICE</p>
                <p className="text-sm text-primary-foreground/80 mt-1">#{invoice.invoiceNumber}</p>
                <p className="text-xs text-primary-foreground/60 mt-1">{new Date(invoice.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
            </div>
          </div>

          {/* Order + Customer Info */}
          <div className="p-8 grid grid-cols-2 gap-8 border-b">
            <div>
              <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-3">Bill To</h3>
              <p className="font-semibold">{invoice.customerName}</p>
              <p className="text-sm text-muted-foreground">{invoice.customerEmail}</p>
              {invoice.customerPhone && <p className="text-sm text-muted-foreground">{invoice.customerPhone}</p>}
              <p className="text-sm text-muted-foreground mt-2">{invoice.shippingAddress}</p>
            </div>
            <div className="text-right">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-3">Order Details</h3>
              <p className="text-sm"><span className="font-medium">Order:</span> {invoice.orderNumber}</p>
              <p className="text-sm mt-1"><span className="font-medium">Date:</span> {new Date(invoice.createdAt).toLocaleDateString("en-IN")}</p>
              <p className="text-sm mt-1"><span className="font-medium">Payment:</span> Cash on Delivery</p>
              <p className="text-sm mt-1"><span className="font-medium">Status:</span> <span className="capitalize">{invoice.status}</span></p>
            </div>
          </div>

          {/* Items Table */}
          <div className="p-8">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left pb-3 font-semibold text-muted-foreground">Item</th>
                  <th className="text-center pb-3 font-semibold text-muted-foreground">Qty</th>
                  <th className="text-right pb-3 font-semibold text-muted-foreground">Unit Price</th>
                  <th className="text-right pb-3 font-semibold text-muted-foreground">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {invoice.items?.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3">
                      <p className="font-medium">{item.productName}</p>
                      {item.variantColor && <p className="text-xs text-muted-foreground">{item.variantColor}</p>}
                    </td>
                    <td className="py-3 text-center">{item.quantity}</td>
                    <td className="py-3 text-right">₹{(item.discountPrice ?? item.price).toLocaleString()}</td>
                    <td className="py-3 text-right font-medium">₹{((item.discountPrice ?? item.price) * item.quantity).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div className="mt-6 border-t pt-4 ml-auto max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>₹{subtotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-₹{discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span className="text-green-600">FREE</span>
              </div>
              <div className="flex justify-between font-bold text-base border-t pt-2">
                <span>Total</span>
                <span>₹{total.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-muted/30 px-8 py-6 text-center text-xs text-muted-foreground border-t">
            <p className="font-medium text-foreground mb-1">Thank you for your order!</p>
            <p>VR Camphor Garland Works — Traditional Indian Wedding Ornaments</p>
            <p className="mt-1">All payments are Cash on Delivery.</p>
          </div>
        </div>
      </div>
    </>
  );
}
