import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface AdminSplash {
  id: number;
  imageUrl: string;
  title?: string | null;
  subtitle?: string | null;
  redirectLink?: string | null;
}

// Static branded splash shown on very first load, before API responds
function BrandedSplash({ onComplete }: { onComplete: () => void }) {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      setTimeout(onComplete, 500);
    }, 2000);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (

    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-primary"
        >
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="flex flex-col items-center"
          >
            <div className="mb-6 h-32 w-32 rounded-full border-4 border-accent p-2 shadow-2xl">
              <div className="flex h-full w-full items-center justify-center rounded-full bg-primary-foreground">
                <span className="font-serif text-4xl font-bold text-primary">VR</span>
              </div>
            </div>
            <h1 className="text-center font-serif text-3xl font-bold text-primary-foreground tracking-wider">
              VR Camphor
            </h1>
            <h2 className="mt-2 text-center font-serif text-lg text-accent tracking-widest uppercase">
              Garland Works
            </h2>
            <div className="mt-8 flex gap-2">
              {[0, 0.2, 0.4].map((delay) => (
                <motion.div
                  key={delay}
                  animate={{ scale: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 1.5, repeat: Infinity, delay }}
                  className="h-2 w-2 rounded-full bg-accent"
                />
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Admin-uploaded splash screen
function AdminSplashScreen({ splash, onDismiss }: { splash: AdminSplash; onDismiss: () => void }) {
  const [countdown, setCountdown] = useState(4);

  useEffect(() => {
    if (countdown <= 0) { onDismiss(); return; }
    const id = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(id);
  }, [countdown, onDismiss]);

  // return (
  //   <div
  //     className="fixed inset-0 z-[9999] flex items-center justify-center bg-black cursor-pointer"
  //     onClick={() => { if (splash.redirectLink) window.location.href = splash.redirectLink; else onDismiss(); }}
  //   >
  //     {/* <img
  //         src={splash.imageUrl}
  //         alt={splash.title ?? "Splash"}
  //         className="w-full h-full object-contain bg-black"
  //       />
  //     <div className="absolute inset-0 bg-black/10" /> */}
  //     <div className="absolute inset-0 overflow-hidden">
  //         <img
  //           src={splash.imageUrl}
  //           alt={splash.title ?? "Splash"}
  //           className="w-full h-full object-cover blur-xl scale-110 opacity-30"
  //         />
  //       </div>

  //       <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/30" />

  //       <img
  //         src={splash.imageUrl}
  //         alt={splash.title ?? "Splash"}
  //         className="relative z-10 max-w-full max-h-full object-contain"
  //       />
  //     <button
  //       onClick={(e) => { e.stopPropagation(); onDismiss(); }}
  //       className="absolute top-8 right-4 bg-black/60 text-white text-sm px-4 py-2 rounded-full backdrop-blur-sm font-medium"
  //     >
  //       Skip {countdown > 0 ? `(${countdown})` : ""}
  //     </button>
  //     {(splash.title || splash.subtitle) && (
  //       <div className="absolute bottom-16 left-0 right-0 text-center px-6">
  //         {splash.title && <h2 className="text-white text-2xl font-bold drop-shadow-lg">{splash.title}</h2>}
  //         {splash.subtitle && <p className="text-white/90 text-base mt-1 drop-shadow-md">{splash.subtitle}</p>}
  //       </div>
  //     )}
  //   </div>
  // );

  return (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-[9999] overflow-hidden bg-[#140707]"
    onClick={() => {
      if (splash.redirectLink) {
        window.location.href = splash.redirectLink;
      } else {
        onDismiss();
      }
    }}
  >
    {/* Blurred Background */}
    <div className="absolute inset-0">
      <img
        src={splash.imageUrl}
        alt={splash.title ?? "Splash"}
        className="h-full w-full object-cover blur-2xl scale-125 opacity-25"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-[#3b0b0b]/40 to-black/60" />
    </div>

    {/* Center Card */}
    <div className="relative z-10 flex h-full items-center justify-center p-4 md:p-8">
      <motion.div
        initial={{ scale: 0.92, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-white/20 max-w-5xl w-full"
      >
        {/* Main Image */}
        <img
          src={splash.imageUrl}
          alt={splash.title ?? "Splash"}
          className="w-full max-h-[85vh] object-contain bg-white"
        />

        {/* Bottom Gradient */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/70 to-transparent" />

        {/* Text Content */}
        {(splash.title || splash.subtitle) && (
          <div className="absolute bottom-6 left-6 right-6 text-white">
            {splash.title && (
              <h2 className="text-2xl md:text-4xl font-bold drop-shadow-xl">
                {splash.title}
              </h2>
            )}

            {splash.subtitle && (
              <p className="mt-2 text-sm md:text-lg text-white/90">
                {splash.subtitle}
              </p>
            )}
          </div>
        )}
      </motion.div>
    </div>

    {/* Skip Button */}
    <button
      onClick={(e) => {
        e.stopPropagation();
        onDismiss();
      }}
      className="absolute right-5 top-5 z-20 rounded-full bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xl border border-white/20 transition hover:bg-white/20"
    >
      Skip {countdown > 0 ? `(${countdown})` : ""}
    </button>
  </motion.div>
);
}

export function SplashScreen({ onComplete }: { onComplete: () => void }) {
  const [adminSplash, setAdminSplash] = useState<AdminSplash | null>(null);
  const [splashChecked, setSplashChecked] = useState(false);
  const [showBranded, setShowBranded] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Check for admin splash first
    const BASE = import.meta.env.BASE_URL || "/";
    const apiBase = BASE.endsWith("/") ? BASE.slice(0, -1) : BASE;
    fetch(`${apiBase}/api/carousels?panel=splash`)
      .then((r) => r.json())
      .then((data: any[]) => {
        const active = Array.isArray(data) ? data.find((c: any) => c.isActive) : null;
        if (active) {
          setAdminSplash(active);
        } else {
          setShowBranded(true);
        }
        setSplashChecked(true);
      })
      .catch(() => {
        setShowBranded(true);
        setSplashChecked(true);
      });
  }, []);

  if (done) return null;

  if (adminSplash && splashChecked) {
    return <AdminSplashScreen splash={adminSplash} onDismiss={() => { setDone(true); onComplete(); }} />;
  }

  if (showBranded) {
    return <BrandedSplash onComplete={() => { setDone(true); onComplete(); }} />;
  }

  return null;
}
