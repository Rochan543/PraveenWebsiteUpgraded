import { useState, useEffect, useRef } from "react";
import { useListChatMessages, getListChatMessagesQueryKey, useSendChatMessage, useListOrders, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MessageSquare, X, Send, Truck, HeadphonesIcon, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useQueryClient } from "@tanstack/react-query";

type ChatTarget = "admin" | "delivery";

export function ChatWidget() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [target, setTarget] = useState<ChatTarget | null>(null);
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const { data: orders } = useListOrders(undefined, {
    query: { enabled: isOpen && !!user, staleTime: 60000, queryKey: getListOrdersQueryKey() },
  });

  const activeDeliveryOrder = (orders as any[])?.find(
    (o: any) => o.deliveryPartnerId && !["delivered", "cancelled", "returned"].includes(o.status)
  );
  const deliveryPartnerId: number | null = activeDeliveryOrder?.deliveryPartnerId ?? null;
  const deliveryPartnerName: string = activeDeliveryOrder?.deliveryPartnerName ?? "Delivery Partner";

  const { data: messagesData, isLoading } = useListChatMessages({
    query: {
      enabled: isOpen && !!user && target !== null,
      queryKey: getListChatMessagesQueryKey(),
      refetchInterval: 3000,
    },
  });

  const sendMessage = useSendChatMessage();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messagesData, isOpen]);

  // Filter messages based on target
  const filteredMessages = (() => {
    if (!messagesData || !user) return [];
    if (target === "delivery" && deliveryPartnerId) {
      return (messagesData as any[]).filter(
        (m) => m.chatType === "delivery_support" &&
          ((m.senderId === user.id && m.recipientId === deliveryPartnerId)
            || (m.senderId === deliveryPartnerId && m.recipientId === user.id))
      );
    }
    if (target === "admin") {
      return (messagesData as any[]).filter(
        (m) => m.chatType === "admin_support"
      );
    }
    return [];
  })();

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const tempMsg = message;
    setMessage("");

    const bodyData: any = { message: tempMsg };
    if (target === "delivery" && deliveryPartnerId) {
      bodyData.recipientId = deliveryPartnerId;
      bodyData.chatType = "delivery_support";
    } else {
      bodyData.chatType = "admin_support";
    }

    sendMessage.mutate({ data: bodyData }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListChatMessagesQueryKey() });
        scrollToBottom();
      },
    });
  };

  if (!user || user.role === "admin" || user.role === "delivery_partner") return null;

  const handleOpen = () => {
    setIsOpen(true);
    setTarget(null);
  };

  const handleClose = () => {
    setIsOpen(false);
    setTarget(null);
    setMessage("");
  };

  const chatHeight = target ? 450 : "auto";
  const minHeight = target ? undefined : 200;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className="absolute bottom-16 right-0 w-[320px] sm:w-[350px] bg-background border border-border shadow-xl rounded-2xl flex flex-col overflow-hidden"
            style={{ height: chatHeight, minHeight }}
          >
            {/* Header */}
            <div className="bg-primary p-3 sm:p-4 text-primary-foreground flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                {target && (
                  <button onClick={() => setTarget(null)} className="text-primary-foreground/70 hover:text-primary-foreground mr-1">
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                )}
                <div className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center font-bold font-serif text-sm">VR</div>
                <div>
                  <h3 className="font-medium text-sm leading-none">
                    {target === "delivery" ? deliveryPartnerName : target === "admin" ? "Admin Support" : "VR Camphor Support"}
                  </h3>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="w-2 h-2 rounded-full bg-green-400" />
                    <span className="text-xs text-primary-foreground/80">Online</span>
                  </div>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/20 h-8 w-8" onClick={handleClose}>
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Who to contact picker */}
            {!target && (
              <div className="p-4 flex flex-col gap-3">
                <p className="text-sm font-medium text-center text-muted-foreground mb-1">Who do you want to contact?</p>

                <button
                  onClick={() => setTarget("admin")}
                  className="flex items-center gap-3 p-3.5 rounded-xl border border-border hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <HeadphonesIcon className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Admin Support</p>
                    <p className="text-xs text-muted-foreground">Orders, payments, account help</p>
                  </div>
                </button>

                {deliveryPartnerId ? (
                  <button
                    onClick={() => setTarget("delivery")}
                    className="flex items-center gap-3 p-3.5 rounded-xl border border-border hover:bg-muted/50 transition-colors text-left"
                  >
                    <div className="h-10 w-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                      <Truck className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">Talk to {deliveryPartnerName}</p>
                      <p className="text-xs text-muted-foreground">Your delivery is on the way</p>
                    </div>
                  </button>
                ) : (
                  <div className="flex items-center gap-3 p-3.5 rounded-xl border border-border/50 bg-muted/20 opacity-60">
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <Truck className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm text-muted-foreground">Delivery Partner</p>
                      <p className="text-xs text-muted-foreground">No active delivery right now</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Chat view */}
            {target && (
              <>
                <div className="flex-1 overflow-y-auto p-4 bg-muted/30 flex flex-col gap-3">
                  {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                      <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
                    </div>
                  ) : filteredMessages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm text-center gap-2">
                      <MessageSquare className="w-8 h-8 opacity-40" />
                      <p>Send a message to start the conversation.</p>
                    </div>
                  ) : (
                    filteredMessages.map((msg: any) => {
                      const isMine = msg.senderId === user.id;
                      return (
                        <div key={msg.id} className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}>
                          <div className={`max-w-[85%] px-3 py-2 rounded-2xl ${isMine ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card border border-border rounded-tl-sm"}`}>
                            {!isMine && <p className="text-[10px] font-semibold text-muted-foreground mb-1">{msg.senderName}</p>}
                            <p className="text-sm">{msg.message}</p>
                          </div>
                          <span className="text-[10px] text-muted-foreground mt-1 mx-1">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="p-3 bg-background border-t border-border shrink-0">
                  <form onSubmit={handleSend} className="flex gap-2">
                    <Input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 rounded-full bg-muted/50 border-transparent focus-visible:ring-primary/50 h-9"
                      disabled={sendMessage.isPending}
                    />
                    <Button
                      type="submit"
                      size="icon"
                      className="rounded-full bg-primary hover:bg-primary/90 shrink-0 h-9 w-9"
                      disabled={!message.trim() || sendMessage.isPending}
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={isOpen ? handleClose : handleOpen}
        className="w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center hover:shadow-xl transition-shadow"
      >
        {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </motion.button>
    </div>
  );
}
