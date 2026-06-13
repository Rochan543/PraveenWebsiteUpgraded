import { useState, useEffect, useRef, useMemo } from "react";
import { DeliveryLayout } from "@/components/layout/DeliveryLayout";
import { useListChatMessages, useSendChatMessage, getListChatMessagesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Send, MessageCircle, ArrowLeft, User } from "lucide-react";

interface Customer {
  id: number;
  name: string;
  role: string;
  lastMessage: string;
  lastTime: string;
}

export default function DeliveryChat() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading } = useListChatMessages({
    query: { queryKey: getListChatMessagesQueryKey(), refetchInterval: 5000 },
  });

  const { mutate: send, isPending: sending } = useSendChatMessage({
    mutation: {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListChatMessagesQueryKey() });
        setMessage("");
      },
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, selectedCustomer]);

  const customers = useMemo<Customer[]>(() => {
    if (!messages) return [];
    const map = new Map<number, Customer>();
    (messages as any[]).filter(m => m.chatType === "delivery_support").forEach((msg) => {
      const customerId = msg.senderRole !== "delivery_partner" ? msg.senderId : msg.recipientId;
      const customerName = msg.senderRole !== "delivery_partner" ? msg.senderName : null;
      if (!customerId || !customerName) return;
      const existing = map.get(customerId);
      if (!existing || new Date(msg.createdAt) > new Date(existing.lastTime)) {
        map.set(customerId, {
          id: customerId,
          name: customerName,
          role: msg.senderRole !== "delivery_partner" ? msg.senderRole : "user",
          lastMessage: msg.message,
          lastTime: msg.createdAt,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => new Date(b.lastTime).getTime() - new Date(a.lastTime).getTime());
  }, [messages]);

  const conversation = useMemo(() => {
    if (!selectedCustomer || !messages) return [];
    return (messages as any[]).filter(
      (m) => m.chatType === "delivery_support" &&
        (m.senderId === selectedCustomer.id || m.recipientId === selectedCustomer.id)
    );
  }, [messages, selectedCustomer]);

  function handleSend() {
    const text = message.trim();
    if (!text || !selectedCustomer) return;
    send({ data: { message: text, recipientId: selectedCustomer.id, chatType: "delivery_support" } as any });
  }

  if (selectedCustomer) {
    return (
      <DeliveryLayout>
        <div className="flex flex-col h-[calc(100vh-10rem)]">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => setSelectedCustomer(null)} className="p-1.5 rounded-full hover:bg-muted">
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-sm leading-none">{selectedCustomer.name}</h2>
              <p className="text-xs text-muted-foreground capitalize mt-0.5">{selectedCustomer.role} customer</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pb-2">
            {conversation.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <MessageCircle className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No messages yet</p>
              </div>
            ) : (
              conversation.map((msg: any) => {
                const isMe = msg.senderId === user?.id;
                return (
                  <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 ${isMe ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-white border border-border rounded-bl-sm"}`}>
                      {!isMe && (
                        <p className="text-[10px] font-semibold text-muted-foreground mb-0.5">{msg.senderName}</p>
                      )}
                      <p className="text-sm leading-relaxed">{msg.message}</p>
                      <p className={`text-[10px] mt-1 ${isMe ? "text-primary-foreground/60 text-right" : "text-muted-foreground"}`}>
                        {new Date(msg.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <div className="flex items-center gap-2 pt-3 border-t bg-gray-50 -mx-4 px-4 pb-2">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
              placeholder="Type a reply..."
              className="flex-1 rounded-full border border-border px-4 py-2 text-sm outline-none focus:border-primary bg-white"
            />
            <Button
              size="icon"
              className="rounded-full shrink-0"
              disabled={!message.trim() || sending}
              onClick={handleSend}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DeliveryLayout>
    );
  }

  return (
    <DeliveryLayout>
      <div>
        <div className="mb-4">
          <h1 className="text-xl font-bold">Customer Chats</h1>
          <p className="text-sm text-muted-foreground">Messages from your delivery customers</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />
            ))}
          </div>
        ) : customers.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <MessageCircle className="h-12 w-12 mx-auto mb-3 opacity-25" />
            <p className="font-medium">No customer messages yet</p>
            <p className="text-xs mt-1">When customers contact you, they will appear here</p>
          </div>
        ) : (
          <div className="space-y-2">
            {customers.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCustomer(c)}
                className="w-full flex items-center gap-3 p-4 bg-white rounded-xl border border-border hover:bg-muted/30 transition-colors text-left"
              >
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm truncate">{c.name}</p>
                    <p className="text-[10px] text-muted-foreground shrink-0">
                      {new Date(c.lastTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{c.lastMessage}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}
