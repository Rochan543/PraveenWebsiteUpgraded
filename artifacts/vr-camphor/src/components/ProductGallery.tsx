import { useState, useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, Maximize2 } from "lucide-react";

interface ProductGalleryProps {
  images: string[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const imgRef = useRef<HTMLImageElement>(null);
  const touchStartX = useRef<number | null>(null);

  const allImages = images.length > 0 ? images : ["/placeholder-product.png"];
  const current = allImages[activeIdx] ?? allImages[0];

  function prev() { setActiveIdx((i) => (i - 1 + allImages.length) % allImages.length); }
  function next() { setActiveIdx((i) => (i + 1) % allImages.length); }

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!zoomed || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) { diff > 0 ? next() : prev(); }
    touchStartX.current = null;
  }

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (!fullscreen) return;
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
      if (e.key === "Escape") setFullscreen(false);
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [fullscreen]);

  return (
    <div className="w-full">
      {/* Main image */}
      <div
        className="relative aspect-square rounded-xl overflow-hidden bg-muted border cursor-zoom-in select-none"
        onMouseEnter={() => setZoomed(false)}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setZoomed(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onClick={() => setFullscreen(true)}
      >
        {zoomed ? (
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `url(${current})`,
              backgroundSize: "250%",
              backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
              backgroundRepeat: "no-repeat",
            }}
          />
        ) : (
          <img
            ref={imgRef}
            src={current}
            alt={productName}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder-product.png"; }}
          />
        )}

        {/* Hover zoom hint */}
        <div className="absolute bottom-2 right-2 bg-black/50 text-white rounded-full p-1.5 opacity-70">
          <ZoomIn className="h-4 w-4" />
        </div>

        {/* Fullscreen button */}
        <button
          className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1.5"
          onClick={(e) => { e.stopPropagation(); setFullscreen(true); }}
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        {/* Nav arrows */}
        {allImages.length > 1 && (
          <>
            <button
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-1.5"
              onClick={(e) => { e.stopPropagation(); prev(); }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-1.5"
              onClick={(e) => { e.stopPropagation(); next(); }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Dot indicators */}
        {allImages.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
            {allImages.map((_, i) => (
              <button
                key={i}
                className={`h-1.5 rounded-full transition-all ${i === activeIdx ? "w-4 bg-white" : "w-1.5 bg-white/60"}`}
                onClick={(e) => { e.stopPropagation(); setActiveIdx(i); }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnail strip */}
      {allImages.length > 1 && (
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
          {allImages.map((img, i) => (
            <button
              key={i}
              className={`h-16 w-16 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${i === activeIdx ? "border-primary shadow-sm" : "border-transparent opacity-60 hover:opacity-100"}`}
              onClick={() => setActiveIdx(i)}
            >
              <img src={img} alt={`${productName} ${i + 1}`} className="h-full w-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder-product.png"; }} />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Modal */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-[9999] bg-black flex items-center justify-center"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <button
            className="absolute top-4 right-4 text-white bg-white/20 rounded-full p-2 z-10"
            onClick={() => setFullscreen(false)}
          >
            <X className="h-6 w-6" />
          </button>
          {allImages.length > 1 && (
            <>
              <button className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-white/20 rounded-full p-2" onClick={prev}>
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-white/20 rounded-full p-2" onClick={next}>
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          <img
            src={current}
            alt={productName}
            className="max-w-full max-h-full object-contain"
            onError={(e) => { (e.target as HTMLImageElement).src = "/placeholder-product.png"; }}
          />
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/70 text-sm">
            {activeIdx + 1} / {allImages.length}
          </div>
        </div>
      )}
    </div>
  );
}
