import { useParams } from "wouter";
import { WholesaleLayout } from "@/components/layout/WholesaleLayout";
import { useGetInvoice, useGenerateInvoice, getGetInvoiceQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Printer, ArrowLeft, Loader2, FileText } from "lucide-react";
import { Link } from "wouter";

export default function WholesaleInvoice() {
  const { id } = useParams<{ id: string }>();
  const orderId = id ? parseInt(id, 10) : 0;
  const queryClient = useQueryClient();

  const { data: invoice, isLoading } = useGetInvoice(orderId, {
    query: { queryKey: getGetInvoiceQueryKey(orderId), enabled: !!orderId },
  });

  const { mutate: generate, isPending: generating } = useGenerateInvoice({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInvoiceQueryKey(orderId) });
        toast({ title: "Invoice generated!" });
      },
    },
  });

  if (isLoading) {
    return (
      <WholesaleLayout title="Invoice">
        <div className="flex items-center justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      </WholesaleLayout>
    );
  }

  if (!invoice) {
    return (
      <WholesaleLayout title="Invoice">
        <div className="text-center py-16 space-y-4">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground opacity-30" />
          <p className="text-muted-foreground">Invoice not yet generated.</p>
          <div className="flex gap-2 justify-center">
            <Button onClick={() => generate({ orderId })} disabled={generating}>
              {generating ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Generating...</> : "Generate Invoice"}
            </Button>
            <Link href={`/wholesale/orders/${orderId}`}>
              <Button variant="outline"><ArrowLeft className="h-4 w-4 mr-2" />Back</Button>
            </Link>
          </div>
        </div>
      </WholesaleLayout>
    );
  }

  const subtotal = invoice.items?.reduce((sum, i) => sum + ((i.discountPrice ?? i.price) * i.quantity), 0) ?? invoice.subtotal ?? 0;
  const discount = invoice.discount ?? 0;

  return (
    <WholesaleLayout title="Invoice">
      <style>{`@media print { .no-print { display: none !important; } body { background: white !important; } }`}</style>
      <div className="space-y-4">
        <div className="no-print flex gap-2">
          <Link href={`/wholesale/orders/${orderId}`}>
            <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-2" />Back</Button>
          </Link>
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-2" />Print / Download
          </Button>
        </div>

        <div className="bg-white border border-border rounded-xl overflow-hidden shadow-sm">
          <div className="bg-primary text-primary-foreground p-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-xl font-bold font-serif">VR Camphor Garland Works</h1>
                <p className="text-primary-foreground/75 text-xs mt-1">Traditional Indian Wedding Ornaments</p>
                <span className="mt-2 inline-block text-[10px] bg-primary-foreground/20 text-primary-foreground px-2 py-0.5 rounded font-bold uppercase tracking-wider">Wholesale Invoice</span>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">INVOICE</p>
                <p className="text-sm text-primary-foreground/80">#{invoice.invoiceNumber}</p>
                <p className="text-xs text-primary-foreground/60">{new Date(invoice.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
            </div>
          </div>

          <div className="p-6 grid grid-cols-2 gap-6 border-b">
            <div>
              <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-2">Bill To</h3>
              <p className="font-semibold text-sm">{invoice.customerName}</p>
              <p className="text-xs text-muted-foreground">{invoice.customerEmail}</p>
              {invoice.customerPhone && <p className="text-xs text-muted-foreground">{invoice.customerPhone}</p>}
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{invoice.shippingAddress}</p>
            </div>
            <div className="text-right">
              <h3 className="text-xs font-semibold uppercase text-muted-foreground tracking-wider mb-2">Order Info</h3>
              <p className="text-xs"><span className="font-medium">Order:</span> {invoice.orderNumber}</p>
              <p className="text-xs mt-1"><span className="font-medium">Date:</span> {new Date(invoice.createdAt).toLocaleDateString("en-IN")}</p>
              <p className="text-xs mt-1"><span className="font-medium">Payment:</span> Cash on Delivery</p>
              <p className="text-xs mt-1 capitalize"><span className="font-medium">Status:</span> {invoice.status}</p>
            </div>
          </div>

          <div className="p-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left pb-3 font-semibold text-muted-foreground text-xs uppercase">Item</th>
                  <th className="text-center pb-3 font-semibold text-muted-foreground text-xs uppercase">Qty</th>
                  <th className="text-right pb-3 font-semibold text-muted-foreground text-xs uppercase">Price</th>
                  <th className="text-right pb-3 font-semibold text-muted-foreground text-xs uppercase">Amount</th>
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
            <div className="mt-5 border-t pt-4 ml-auto max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>₹{subtotal.toLocaleString()}</span></div>
              {discount > 0 && <div className="flex justify-between text-green-600"><span>Discount</span><span>-₹{discount.toLocaleString()}</span></div>}
              <div className="flex justify-between text-muted-foreground"><span>Delivery</span><span className="text-green-600">FREE</span></div>
              <div className="flex justify-between font-bold text-base border-t pt-2"><span>Total (COD)</span><span>₹{invoice.total.toLocaleString()}</span></div>
            </div>
          </div>

          <div className="bg-muted/30 px-6 py-5 text-center text-xs text-muted-foreground border-t">
            <p className="font-medium text-foreground mb-1">Thank you for your wholesale order!</p>
            <p>VR Camphor Garland Works — Traditional Indian Wedding Ornaments</p>
            <p className="mt-1">All payments are Cash on Delivery.</p>
          </div>
        </div>
      </div>
    </WholesaleLayout>
  );
}
