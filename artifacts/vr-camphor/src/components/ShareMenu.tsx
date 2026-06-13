import { useState } from "react";
import { Share2, MessageCircle, Send, Facebook, Link2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";

interface ShareMenuProps {
  title: string;
  url?: string;
  className?: string;
}

export function ShareMenu({ title, url, className }: ShareMenuProps) {
  const [open, setOpen] = useState(false);
  const shareUrl = url || window.location.href;
  const text = `Check out ${title} on VR Camphor Garland Works!`;

  async function handleNativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url: shareUrl });
        setOpen(false);
      } catch {}
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast({ title: "Link copied!" });
      setOpen(false);
    });
  }

  const options = [
    {
      label: "WhatsApp",
      icon: MessageCircle,
      color: "text-green-600",
      bg: "bg-green-50 hover:bg-green-100",
      action: () => { window.open(`https://wa.me/?text=${encodeURIComponent(text + "\n" + shareUrl)}`, "_blank"); setOpen(false); },
    },
    {
      label: "Telegram",
      icon: Send,
      color: "text-blue-500",
      bg: "bg-blue-50 hover:bg-blue-100",
      action: () => { window.open(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`, "_blank"); setOpen(false); },
    },
    {
      label: "Facebook",
      icon: Facebook,
      color: "text-blue-700",
      bg: "bg-blue-50 hover:bg-blue-100",
      action: () => { window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, "_blank"); setOpen(false); },
    },
    {
      label: "Copy Link",
      icon: Link2,
      color: "text-foreground",
      bg: "bg-muted hover:bg-muted/80",
      action: copyLink,
    },
  ];

  if (typeof navigator.share === "function") {
    options.unshift({
      label: "Share",
      icon: Share2,
      color: "text-primary",
      bg: "bg-primary/10 hover:bg-primary/20",
      action: handleNativeShare,
    });
  }

  return (
    <div className={`relative ${className}`}>
      <Button
        size="sm"
        variant="outline"
        className="gap-1.5"
        onClick={() => setOpen(!open)}
      >
        <Share2 className="h-4 w-4" />
        <span className="hidden sm:inline">Share</span>
      </Button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 bottom-full mb-2 z-50 bg-background border border-border rounded-xl shadow-xl p-3 w-52">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Share via</p>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1">
              {options.map((opt) => (
                <button
                  key={opt.label}
                  className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors ${opt.bg} ${opt.color}`}
                  onClick={opt.action}
                >
                  <opt.icon className="h-4 w-4" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
