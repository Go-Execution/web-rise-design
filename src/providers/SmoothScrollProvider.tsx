"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
} from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { webglBus } from "@/providers/WebGLStateStore";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface SmoothScrollContextValue {
  scrollToTarget: (target: string | number) => void;
  setScrollLocked: (locked: boolean) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollToTarget: () => {},
  setScrollLocked: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const lenisRef = useRef<Lenis | null>(null);
  // Lock requests can arrive before Lenis exists (child effects run first),
  // so the desired state is tracked independently and applied on creation.
  const lockCountRef = useRef(0);
  const reducedMotion = useReducedMotionSafe();

  useEffect(() => {
    const lenis = new Lenis({
      lerp: reducedMotion ? 1 : 0.118,
      wheelMultiplier: 1.0,
      smoothWheel: !reducedMotion,
      syncTouch: false,
    });
    lenisRef.current = lenis;
    if (lockCountRef.current > 0) lenis.stop();

    const onLenisScroll = (e: Lenis) => {
      webglBus.scrollY = e.scroll;
      webglBus.scrollProgress = e.progress;
      webglBus.scrollVelocity = e.velocity;
      ScrollTrigger.update();
    };
    lenis.on("scroll", onLenisScroll);

    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    // Layout shifts once fonts land and once the preloader releases the page.
    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh).catch(() => {});
    window.addEventListener("webrise:ready", refresh);

    return () => {
      window.removeEventListener("webrise:ready", refresh);
      gsap.ticker.remove(tickerCallback);
      lenis.off("scroll", onLenisScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToTarget = useCallback(
    (target: string | number) => {
      const lenis = lenisRef.current;
      const duration = reducedMotion ? 0 : 1.15;
      let resolved: string | number = target === "#top" ? 0 : target;
      if (
        resolved === "#work" &&
        typeof window !== "undefined" &&
        window.innerWidth < 768
      ) {
        resolved = "#work-mobile";
      }

      if (lenis) {
        lenis.scrollTo(resolved, { duration, force: true });
        return;
      }
      if (typeof resolved === "number") {
        window.scrollTo({ top: resolved });
      } else {
        document.querySelector(resolved)?.scrollIntoView();
      }
    },
    [reducedMotion]
  );

  const setScrollLocked = useCallback((locked: boolean) => {
    lockCountRef.current = Math.max(0, lockCountRef.current + (locked ? 1 : -1));
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (lockCountRef.current > 0) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, []);

  return (
    <SmoothScrollContext.Provider value={{ scrollToTarget, setScrollLocked }}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
