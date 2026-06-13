import { useState, useEffect, useRef } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useListChatThreads, getListChatThreadsQueryKey,
  useGetChatThread, getGetChatThreadQueryKey,
  useSendChatMessage, getListChatMessagesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { MessageSquare, Send, User } from "lucide-react";

export default function AdminChat() {
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: threads, isLoading: threadsLoading } = useListChatThreads({
    query: { queryKey: getListChatThreadsQueryKey(), refetchInterval: 5000 },
  });

  const { data: messages, isLoading: msgsLoading } = useGetChatThread(selectedUserId!, {
    query: {
      queryKey: getGetChatThreadQueryKey(selectedUserId!),
      enabled: !!selectedUserId,
      refetchInterval: 3000,
    },
  });

  const { mutate: sendMessage, isPending } = useSendChatMessage({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetChatThreadQueryKey(selectedUserId!) });
        queryClient.invalidateQueries({ queryKey: getListChatThreadsQueryKey() });
        setMessage("");
      },
      onError: () => toast({ title: "Failed to send message", variant: "destructive" }),
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || !selectedUserId) return;
    sendMessage({ data: { message, recipientId: selectedUserId, chatType: "admin_support" } as any });
  }

  const selectedThread = threads?.find((t) => t.userId === selectedUserId);

  return (
    <AdminLayout>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">Live Chat</h1>

        <div className="grid gap-4 lg:grid-cols-3 h-[calc(100vh-12rem)]">
          {/* Thread List */}
          <Card className="overflow-hidden flex flex-col">
            <CardHeader className="py-3 px-4 border-b bg-muted/30">
              <CardTitle className="text-sm font-medium">Conversations</CardTitle>
            </CardHeader>
            <div className="flex-1 overflow-y-auto">
              {threadsLoading ? (
                <div className="p-4 text-center text-muted-foreground text-sm">Loading...</div>
              ) : threads?.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 opacity-40" />
                  No messages yet
                </div>
              ) : (
                threads?.map((thread) => (
                  <button
                    key={thread.userId}
                    onClick={() => setSelectedUserId(thread.userId)}
                    className={`w-full text-left p-4 border-b hover:bg-muted/40 transition-colors ${selectedUserId === thread.userId ? "bg-primary/5 border-l-4 border-l-primary" : ""}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm truncate">{thread.userName}</p>
                          {thread.unreadCount > 0 && (
                            <span className="bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5 ml-1 shrink-0">{thread.unreadCount}</span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{thread.lastMessage}</p>
                        <p className="text-xs text-muted-foreground/60 mt-0.5 capitalize">{thread.userRole}</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </Card>

          {/* Chat Window */}
          <Card className="lg:col-span-2 flex flex-col overflow-hidden">
            {!selectedUserId ? (
              <CardContent className="flex-1 flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>Select a conversation to start chatting</p>
                </div>
              </CardContent>
            ) : (
              <>
                <CardHeader className="py-3 px-4 border-b bg-muted/30 flex-row items-center gap-3 space-y-0">
                  <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <User className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">{selectedThread?.userName}</p>
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-green-500"></span>
                      <span className="text-xs text-muted-foreground capitalize">{selectedThread?.userRole}</span>
                    </div>
                  </div>
                </CardHeader>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-muted/10">
                  {msgsLoading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading...</div>
                  ) : (
                    messages?.map((msg) => {
                      const isAdmin = msg.senderRole === "admin";
                      return (
                        <div key={msg.id} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                          <div className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm ${isAdmin ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-card border border-border rounded-tl-sm"}`}>
                            {!isAdmin && <p className="text-xs font-medium mb-1 opacity-70">{msg.senderName}</p>}
                            <p>{msg.message}</p>
                            <p className={`text-[10px] mt-1 ${isAdmin ? "text-primary-foreground/60" : "text-muted-foreground"}`}>
                              {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <div className="p-3 border-t bg-background">
                  <form onSubmit={handleSend} className="flex gap-2">
                    <Input
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Type a reply..."
                      disabled={isPending}
                      className="flex-1 rounded-full bg-muted/50"
                    />
                    <Button type="submit" size="icon" className="rounded-full shrink-0" disabled={!message.trim() || isPending}>
                      <Send className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
