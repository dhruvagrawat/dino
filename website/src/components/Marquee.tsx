/** A tilted, endlessly scrolling text band. */
export function Marquee({ items, bg, fg, tilt = -2, reverse = false, dur = 28 }: { items: string[]; bg: string; fg: string; tilt?: number; reverse?: boolean; dur?: number }) {
  const row = items.flatMap((t, i) => [
    <span key={`t${i}`} className="px-6">{t}</span>,
    <span key={`s${i}`} aria-hidden className="px-2 opacity-60">✦</span>,
  ]);
  return (
    <div className="relative z-10 -mx-4 overflow-hidden border-y-[3px] border-black py-3" style={{ background: bg, color: fg, transform: `rotate(${tilt}deg)` }} aria-hidden>
      <div className={`marquee ${reverse ? "reverse" : ""} whitespace-nowrap font-display text-2xl uppercase sm:text-4xl`} style={{ ["--dur" as string]: `${dur}s` }}>
        <div className="flex">{row}</div>
        <div className="flex">{row}</div>
      </div>
    </div>
  );
}
