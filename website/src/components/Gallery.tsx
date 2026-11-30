import Image from "next/image";

const SHOTS = [
  ["01-home", "Pick your bot"],
  ["02-city", "Neon City at night"],
  ["03-lava", "Lava Forge"],
  ["04-frost", "Frost Peak"],
  ["05-sky", "Sky Bridge"],
  ["06-overdrive", "Overdrive"],
  ["07-orbit", "Orbit"],
  ["08-bots", "The bots"],
];

function Phone({ src, label, tilt }: { src: string; label: string; tilt: number }) {
  return (
    <figure className="mx-3 shrink-0 transition-transform duration-300 hover:scale-105" style={{ transform: `rotate(${tilt}deg)` }}>
      <div className="overflow-hidden rounded-[1.6rem] border-[6px] border-black bg-black shadow-[8px_8px_0_rgba(0,0,0,.6)]">
        <Image src={`/screenshots/${src}.jpg`} alt={label} width={540} height={960} className="block h-auto w-[150px] sm:w-[200px]" />
      </div>
      <figcaption className="mt-3 text-center font-display text-[10px] uppercase tracking-widest text-dim">{label}</figcaption>
    </figure>
  );
}

/** Two counter-scrolling reels of real in-game screenshots. */
export function Gallery() {
  const rowA = SHOTS.slice(0, 4).concat(SHOTS.slice(4));
  const rowB = [...SHOTS].reverse();
  const reel = (row: typeof SHOTS, reverse: boolean) => (
    <div className="overflow-hidden py-4">
      <div className={`marquee ${reverse ? "reverse" : ""}`} style={{ ["--dur" as string]: "48s" }}>
        {[0, 1].map((k) => (
          <div key={k} className="flex">
            {row.map(([src, label], i) => (
              <Phone key={`${k}-${src}`} src={src} label={label} tilt={(i % 2 ? 1 : -1) * 2} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
  return (
    <div className="space-y-6">
      {reel(rowA, false)}
      <div className="hidden md:block">{reel(rowB, true)}</div>
    </div>
  );
}
