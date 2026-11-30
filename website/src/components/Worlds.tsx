"use client";

// Scroll-pinned horizontal journey through the six worlds. Vertical scroll drives a
// single CSS variable (--p, 0..1); every parallax layer is just calc() on that.
import { useEffect, useRef, useState } from "react";
import { PixelArt } from "./PixelArt";
import * as PX from "@/lib/pixels";
import { WORLDS, World, rng } from "@/lib/worlds";

const N = WORLDS.length;

function Scenery({ w, layer, seed }: { w: World; layer: "far" | "near"; seed: number }) {
  const r = rng(seed);
  const color = layer === "far" ? w.far : w.near;
  const items: React.ReactNode[] = [];
  let x = -10;
  let i = 0;
  while (x < 160) {
    const bw = 5 + r() * 8; // in vw
    const bh = (layer === "far" ? 18 : 10) + r() * (layer === "far" ? 26 : 16); // % of panel height
    const key = `${layer}${i++}`;
    if (w.scenery === "peaks") {
      const s = bh * 1.6;
      items.push(
        <div key={key} className="absolute" style={{ left: `${x}vw`, bottom: `calc(-${s / 2}vh)`, width: `${s}vh`, height: `${s}vh`, background: color, transform: "rotate(45deg)" }}>
          <div className="absolute left-0 top-0 h-[28%] w-[28%] bg-white/90" />
        </div>
      );
      x += bw * 1.6;
    } else if (w.scenery === "clouds") {
      items.push(
        <div key={key} className="absolute rounded-full" style={{ left: `${x}vw`, bottom: `${r() * (layer === "far" ? 40 : 20)}%`, width: `${bw * 2.2}vw`, height: `${bh * 0.45}vh`, background: color, opacity: 0.9 }}>
          <div className="absolute rounded-full" style={{ left: "20%", top: "-45%", width: "45%", height: "100%", background: color }} />
        </div>
      );
      x += bw * 2;
    } else if (w.scenery === "hills") {
      items.push(<div key={key} className="absolute rounded-t-full" style={{ left: `${x}vw`, bottom: 0, width: `${bw * 2.6}vw`, height: `${bh * 0.6}%`, background: color }} />);
      x += bw * 1.9;
    } else {
      const wins = layer === "near" ? Array.from({ length: Math.floor(r() * 9) }, () => [r() * 80, r() * 80]) : [];
      items.push(
        <div key={key} className="absolute" style={{ left: `${x}vw`, bottom: 0, width: `${bw}vw`, height: `${bh}%`, background: color }}>
          {wins.map(([wx, wy], j) => (
            <span key={j} className="absolute h-[7px] w-[5px]" style={{ left: `${10 + wx * 0.8}%`, top: `${8 + wy * 0.85}%`, background: w.id === "lava" ? "#ff9a3c" : "#ffd84f", opacity: w.id === "frost" || w.id === "sky" ? 0 : 0.85 }} />
          ))}
        </div>
      );
      x += bw + 0.4 + r() * 1.2;
    }
  }
  return <>{items}</>;
}

function Weather({ w, seed }: { w: World; seed: number }) {
  if (!w.weather) return null;
  const r = rng(seed);
  const n = w.weather === "streaks" ? 14 : 40;
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: n }, (_, i) => {
        const left = r() * 100, top = r() * 70, d = 2 + r() * 4, delay = -r() * 6;
        if (w.weather === "stars") return <span key={i} className="absolute bg-white" style={{ left: `${left}%`, top: `${top}%`, width: r() < 0.2 ? 3 : 2, height: r() < 0.2 ? 3 : 2, opacity: 0.4 + r() * 0.6, animation: `blink ${d}s steps(1) ${delay}s infinite` }} />;
        if (w.weather === "streaks") return <span key={i} className="absolute h-[2px] bg-white/80" style={{ left: `${left}%`, top: `${top}%`, width: `${4 + r() * 8}vw`, animation: `streak ${0.6 + r() * 0.6}s linear ${delay}s infinite` }} />;
        if (w.weather === "snow") return <span key={i} className="absolute bg-white" style={{ left: `${left}%`, top: "-2%", width: 4, height: 4, animation: `snow ${d + 3}s linear ${delay}s infinite` }} />;
        return <span key={i} className="absolute" style={{ left: `${left}%`, bottom: "22%", width: 3, height: 3, background: r() < 0.5 ? "#ff6a1f" : "#ffe14f", animation: `ember ${d}s linear ${delay}s infinite` }} />;
      })}
    </div>
  );
}

function HazardArt({ w, px }: { w: World; px: number }) {
  const ob = { X: w.id === "lava" ? "#7d8199" : w.id === "frost" ? "#2f7de1" : "#ff4f7b", A: w.id === "lava" ? "#ff6a1f" : w.id === "frost" ? "#ffffff" : "#ffe14f" };
  switch (w.hazardKind) {
    case "cone":
      return (
        <div className="flex items-end gap-[6vw]">
          <PixelArt matrix={PX.CONE} palette={ob} px={px} />
          <div className="float mb-[14vh]">
            <PixelArt matrix={PX.DRONE_UP} palette={{ X: "#b8bfe0", A: "#ff3b5c", D: "#1b1f33" }} px={px} />
          </div>
        </div>
      );
    case "crates":
      return <PixelArt matrix={PX.CRATES} palette={{ X: "#2ee6d6", A: "#15102b" }} px={px} />;
    case "meteor":
      return (
        <div className="mb-[10vh]" style={{ animation: "meteor 2.4s linear infinite" }}>
          <PixelArt matrix={PX.METEOR} palette={{ X: "#8a5a44", A: "#ff9f43" }} px={px} />
        </div>
      );
    case "geyser":
      return (
        <div className="relative flex flex-col items-center">
          <div style={{ transformOrigin: "bottom", animation: "erupt 1.6s ease-in-out infinite" }}>
            <PixelArt matrix={PX.FLAME_A} palette={{ X: "#ff6a1f", A: "#ffe14f", O: "#6e1a0c" }} px={px} />
          </div>
          <PixelArt matrix={PX.VENT} palette={{ X: "#5b5f75", A: "#ffb43c", D: "#1a0d0a" }} px={px} />
        </div>
      );
    case "icicle":
      return (
        <div className="relative flex flex-col items-center">
          <div style={{ animation: "icefall 2.2s cubic-bezier(.5,0,1,.6) infinite" }}>
            <PixelArt matrix={PX.ICICLE} palette={{ X: "#bfe3ff", A: "#ffffff" }} px={px} />
          </div>
          <div className="mt-1 h-2 w-16 rounded-full bg-[#14304f]/30" style={{ animation: "shadow 2.2s cubic-bezier(.5,0,1,.6) infinite" }} />
        </div>
      );
    default:
      return null;
  }
}

function Panel({ w, i, px }: { w: World; i: number; px: number }) {
  const local = `(var(--p, 0) * ${N - 1} - ${i})`;
  const bot = PX.RUNNER_SPRITES[(["volt", "zip", "brick", "nova", "volt", "zip"] as const)[i]];
  return (
    <div className="relative h-full w-screen shrink-0 overflow-hidden" style={{ background: `linear-gradient(${w.skyTop}, ${w.skyBottom} 72%)` }}>
      {/* sun / moon / planet */}
      <div className="absolute top-[36vh] rounded-full sm:top-[16vh]" style={{ right: "12vw", width: "min(22vw,180px)", aspectRatio: "1", background: w.sun, boxShadow: `0 0 80px 20px ${w.sun}55`, transform: `translateX(calc(${local} * 6vw))` }} />
      <Weather w={w} seed={i * 31 + 5} />
      {/* far + near layers drift at different rates as the track slides */}
      <div className="absolute inset-x-[-30vw] bottom-[22%] h-[52%]" style={{ transform: `translateX(calc(${local} * 22vw))` }}>
        <Scenery w={w} layer="far" seed={i * 7 + 1} />
      </div>
      <div className="absolute inset-x-[-30vw] bottom-[22%] h-[38%]" style={{ transform: `translateX(calc(${local} * 9vw))` }}>
        <Scenery w={w} layer="near" seed={i * 13 + 3} />
      </div>
      {/* ground */}
      <div className="absolute inset-x-0 bottom-0 h-[22%]" style={{ background: w.ground, borderTop: `4px solid ${w.line}`, boxShadow: `0 -4px 24px ${w.line}66` }}>
        <div className="absolute inset-0 opacity-40" style={{ backgroundImage: `linear-gradient(90deg, ${w.line}55 2px, transparent 2px)`, backgroundSize: "48px 100%", animation: "grid 0.6s linear infinite" }} />
        {w.hazardKind === "gap" && (
          <div className="absolute -top-1 bottom-0 left-[58%] w-[16vw] max-w-[180px]" style={{ background: `linear-gradient(${w.skyBottom}, #ffd1ea)` }}>
            <div className="absolute inset-x-[10%] top-[40%] h-6 rounded-full bg-white/80" />
          </div>
        )}
      </div>
      {/* the bot runs on, the hazard waits ahead */}
      <div className="absolute bottom-[22%] left-[12vw]" style={{ transform: `translateX(calc(${local} * -4vw))` }}>
        <div className={w.hazardKind === "gap" ? "float" : ""}>
          <div className="relative run-frames">
            <PixelArt matrix={bot.runA} palette={{ ...w.skin, E: w.skin.A }} px={px} />
            <div className="absolute inset-0">
              <PixelArt matrix={bot.runB} palette={{ ...w.skin, E: w.skin.A }} px={px} />
            </div>
          </div>
        </div>
      </div>
      <div className="absolute bottom-[22%] left-[58%]" style={{ transform: `translateX(calc(-50% + ${local} * -14vw))` }}>
        <HazardArt w={w} px={px} />
      </div>

      {/* copy */}
      <div className="absolute left-[6vw] right-[6vw] top-[13vh] sm:top-[15vh]" style={{ color: w.ink, transform: `translateX(calc(${local} * -18vw))` }}>
        <p className="font-display text-xs tracking-[0.35em] sm:text-sm" style={{ color: w.accent }}>
          world {String(i + 1).padStart(2, "0")} / {String(N).padStart(2, "0")} · {w.cost}
        </p>
        <h3 className="mt-3 font-display text-[clamp(2.6rem,10vw,8.5rem)] leading-[0.9] uppercase" style={{ textShadow: "6px 6px 0 rgba(0,0,0,.25)" }}>
          {w.name}
        </h3>
        <p className="mt-4 max-w-md text-base font-medium sm:text-lg" style={{ opacity: 0.9 }}>
          {w.tagline}
        </p>
        <p className="mt-4 inline-flex items-center gap-3 border-2 px-3 py-1.5 font-display text-[11px] uppercase tracking-wider sm:text-xs" style={{ borderColor: w.accent, color: w.accent, background: "rgba(0,0,0,.18)" }}>
          ⚠ {w.hazard} <span style={{ background: w.accent, color: w.skyTop }} className="px-2 py-0.5">{w.mult}</span>
        </p>
      </div>
      <p className="absolute right-[4vw] top-[14vh] hidden font-jp text-[clamp(1.5rem,3vw,2.6rem)] leading-none md:block" style={{ writingMode: "vertical-rl", color: w.ink, opacity: 0.55, transform: `translateY(calc(${local} * 12vh))` }}>
        {w.jp}
      </p>
    </div>
  );
}

export function Worlds() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [px, setPx] = useState(6);

  useEffect(() => {
    const el = ref.current!;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / total));
      el.style.setProperty("--p", p.toFixed(4));
      setActive(Math.min(N - 1, Math.round(p * (N - 1))));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      setPx(window.innerWidth < 640 ? 4 : window.innerWidth < 1100 ? 5 : 6);
      onScroll();
    };
    onResize();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section id="worlds" ref={ref} className="relative" style={{ height: `${N * 100}vh` }} aria-label="The six worlds">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="flex h-full will-change-transform" style={{ width: `${N * 100}vw`, transform: `translateX(calc(var(--p, 0) * -${(N - 1) * 100}vw))` }}>
          {WORLDS.map((w, i) => (
            <Panel key={w.id} w={w} i={i} px={px} />
          ))}
        </div>
        {/* journey meter */}
        <div className="absolute inset-x-0 bottom-4 z-10 flex items-center justify-center gap-2 px-4 sm:bottom-6">
          {WORLDS.map((w, i) => (
            <div key={w.id} className="flex flex-col items-center gap-1">
              <span className="h-2 w-8 border-2 border-black transition-all sm:w-14" style={{ background: i <= active ? WORLDS[active].accent : "rgba(255,255,255,.25)" }} />
              <span className="hidden font-display text-[9px] uppercase tracking-wider text-white/80 sm:block" style={{ opacity: i === active ? 1 : 0.45 }}>
                {w.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
