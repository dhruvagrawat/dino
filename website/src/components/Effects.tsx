"use client";

import { useEffect, useRef, useState } from "react";

/** Reveals every [data-reveal] element as it scrolls into view, and drives the energy bar. */
export function Effects() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A fully clipped element (the "wipe" reveal) never counts as intersecting in Chrome,
    // so those are triggered by watching their parent instead.
    const targets = new Map<Element, Element[]>();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          targets.get(e.target)?.forEach((el) => el.classList.add("in"));
          io.unobserve(e.target);
        }),
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
    document.querySelectorAll("[data-reveal]").forEach((el) => {
      const watch = el.getAttribute("data-reveal") === "wipe" && el.parentElement ? el.parentElement : el;
      targets.set(watch, [...(targets.get(watch) ?? []), el]);
      io.observe(watch);
    });
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? window.scrollY / max : 0;
        if (bar.current) bar.current.style.transform = `scaleX(${p})`;
        document.documentElement.style.setProperty("--sy", String(window.scrollY));
        document.documentElement.dataset.scrolled = window.scrollY > 40 ? "1" : "0";
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-black/40" aria-hidden>
      <div ref={bar} className="h-full origin-left bg-gradient-to-r from-cyan via-violet to-pink" style={{ transform: "scaleX(0)" }} />
    </div>
  );
}

/** Counts up to `to` when scrolled into view. */
export function Counter({ to, pad = 2 }: { to: number; pad?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / 900);
        setN(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{String(n).padStart(pad, "0")}</span>;
}
