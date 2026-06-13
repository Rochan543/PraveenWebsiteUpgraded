import { useState, useEffect, useCallback } from "react";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useListCarousels } from "@workspace/api-client-react";
import { Link } from "wouter";

interface CarouselBannerProps {
  panel: string;
  className?: string;
  autoPlayMs?: number;
}

const FALLBACKS: Record<string, { title: string; subtitle: string; gradient: string }> = {
  user: { title: "Fresh Camphor Garlands", subtitle: "Delivered fresh for every occasion", gradient: "from-primary via-primary/80 to-primary/60" },
  wholesale: { title: "Wholesale Camphor Products", subtitle: "Bulk orders with special pricing", gradient: "from-indigo-700 via-indigo-600 to-indigo-500" },
  public: { title: "VR Camphor Garland Works", subtitle: "Premium handcrafted garlands since 1995", gradient: "from-primary via-primary/80 to-accent/80" },
  flash_sale: { title: "⚡ Flash Sale Live!", subtitle: "Limited time — grab the deals now!", gradient: "from-orange-600 via-orange-500 to-amber-400" },
  festival: { title: "Festival Collection", subtitle: "Special festive garlands and decorations", gradient: "from-rose-600 via-rose-500 to-pink-400" },
  splash: { title: "VR Camphor", subtitle: "Pure. Traditional. Auspicious.", gradient: "from-primary via-primary/90 to-accent" },
};

function FallbackBanner({ panel, className }: { panel: string; className: string }) {
  const fb = FALLBACKS[panel] ?? FALLBACKS.user;
  return (
    <div className={`relative overflow-hidden rounded-xl aspect-[16/7] ${className}`}>
      <div className={`absolute inset-0 bg-gradient-to-r ${fb.gradient}`} />
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-4 right-6 text-9xl">🌸</div>
        <div className="absolute bottom-4 left-6 text-7xl">🪷</div>
      </div>
      <div className="relative h-full flex flex-col justify-center px-5">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-white/80" />
          <span className="text-white/70 text-xs font-medium uppercase tracking-widest">VR Camphor Garland Works</span>
        </div>
        <h2 className="text-white font-bold text-xl leading-tight drop-shadow">{fb.title}</h2>
        <p className="text-white/80 text-xs mt-1">{fb.subtitle}</p>
      </div>
    </div>
  );
}

export function CarouselBanner({ panel, className = "", autoPlayMs = 3500 }: CarouselBannerProps) {
  const { data: slides, isLoading } = useListCarousels({ panel });
  const [idx, setIdx] = useState(0);
  const activeSlides = (slides ?? []).filter((s: any) => s.isActive);

  const next = useCallback(() => setIdx((i) => (i + 1) % Math.max(activeSlides.length, 1)), [activeSlides.length]);
  const prev = () => setIdx((i) => (i - 1 + Math.max(activeSlides.length, 1)) % Math.max(activeSlides.length, 1));

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const id = setInterval(next, autoPlayMs);
    return () => clearInterval(id);
  }, [activeSlides.length, next, autoPlayMs]);

  if (isLoading) {
    return <div className={`relative overflow-hidden rounded-xl aspect-[16/7] bg-muted animate-pulse ${className}`} />;
  }

  if (!activeSlides.length) {
    return <FallbackBanner panel={panel} className={className} />;
  }

  const slide = activeSlides[idx];

  const inner = (
    <div className={`relative overflow-hidden rounded-xl aspect-[16/7] bg-primary/10 ${className}`}>
      <img
        key={slide.id}
        src={slide.imageUrl}
        alt={slide.title ?? ""}
        className="w-full h-full object-cover transition-opacity duration-500"
        onError={(e) => {
          const el = e.target as HTMLImageElement;
          el.style.display = "none";
          const fb = FALLBACKS[panel] ?? FALLBACKS.user;
          el.parentElement!.style.background = `linear-gradient(to right, var(--primary), var(--accent))`;
        }}
      />
      {(slide.title || slide.subtitle) && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-4">
          <div>
            {slide.title && <h3 className="text-white font-bold text-base leading-tight">{slide.title}</h3>}
            {slide.subtitle && <p className="text-white/80 text-xs mt-0.5">{slide.subtitle}</p>}
          </div>
        </div>
      )}
      {activeSlides.length > 1 && (
        <>
          <button onClick={(e) => { e.preventDefault(); prev(); }} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-1">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button onClick={(e) => { e.preventDefault(); next(); }} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-1">
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
      {activeSlides.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
          {activeSlides.map((_: any, i: number) => (
            <button key={i} onClick={(e) => { e.preventDefault(); setIdx(i); }}
              className={`h-1.5 rounded-full transition-all ${i === idx ? "w-5 bg-white" : "w-1.5 bg-white/50"}`}
            />
          ))}
        </div>
      )}
    </div>
  );

  return slide.redirectLink ? <Link href={slide.redirectLink}>{inner}</Link> : inner;
}
