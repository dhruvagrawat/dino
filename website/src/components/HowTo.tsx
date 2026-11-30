import { PixelArt } from "./PixelArt";
import * as PX from "@/lib/pixels";

const BOT = { X: "#eeeaff", A: "#2ee6d6", E: "#2ee6d6" };

function Stage({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="relative h-48 overflow-hidden border-b-4 border-cyan bg-gradient-to-b from-[#07061a] to-[#2a1458]" aria-label={label} role="img">
      {children}
    </div>
  );
}

export function HowTo() {
  const cards = [
    {
      key: "TAP",
      jp: "タップ",
      title: "Tap to hop",
      body: "Tap anywhere on screen. A quick tap is a short, snappy hop.",
      stage: (
        <Stage label="The bot hops over a cone">
          <div className="absolute bottom-0 left-8" style={{ animation: "hop 1.8s cubic-bezier(.3,0,.3,1) infinite" }}>
            <PixelArt matrix={PX.VOLT.jump} palette={BOT} px={3} />
          </div>
          <div className="absolute bottom-0" style={{ animation: "slide 1.8s linear infinite" }}>
            <PixelArt matrix={PX.CONE} palette={{ X: "#ff4f7b", A: "#ffe14f" }} px={3} />
          </div>
        </Stage>
      ),
    },
    {
      key: "HOLD",
      jp: "ホールド",
      title: "Hold to soar",
      body: "Keep your finger down for a big jump over tall crate stacks.",
      stage: (
        <Stage label="The bot jumps high over crates">
          <div className="absolute bottom-0 left-8" style={{ animation: "hop-high 1.8s cubic-bezier(.3,0,.3,1) infinite" }}>
            <PixelArt matrix={PX.VOLT.jump} palette={BOT} px={3} />
          </div>
          <div className="absolute bottom-0" style={{ animation: "slide 1.8s linear infinite" }}>
            <PixelArt matrix={PX.CRATES} palette={{ X: "#ff4f7b", A: "#ffe14f" }} px={3} />
          </div>
        </Stage>
      ),
    },
    {
      key: "SWIPE ↓",
      jp: "スワイプ",
      title: "Swipe down to duck",
      body: "Slide under patrol drones, or slam down fast mid-air. Two thumbs work too.",
      stage: (
        <Stage label="The bot ducks under a drone">
          <div className="absolute bottom-0 left-8">
            <div className="relative run-frames">
              <PixelArt matrix={PX.VOLT.duckA} palette={BOT} px={3} />
              <div className="absolute inset-0">
                <PixelArt matrix={PX.VOLT.duckB} palette={BOT} px={3} />
              </div>
            </div>
          </div>
          <div className="absolute bottom-[58px]" style={{ animation: "slide 1.6s linear infinite" }}>
            <PixelArt matrix={PX.DRONE_UP} palette={{ X: "#b8bfe0", A: "#ff3b5c", D: "#1b1f33" }} px={3} />
          </div>
        </Stage>
      ),
    },
  ];
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {cards.map((c, i) => (
        <article key={c.key} data-reveal className="border-[3px] border-black bg-card shadow-[8px_8px_0_#000]" style={{ ["--delay" as string]: `${i * 0.12}s` }}>
          {c.stage}
          <div className="p-6">
            <div className="flex items-baseline justify-between">
              <p className="font-display text-3xl text-gold">{c.key}</p>
              <p className="font-jp text-sm text-dim">{c.jp}</p>
            </div>
            <h3 className="mt-2 text-xl font-bold text-ink">{c.title}</h3>
            <p className="mt-2 text-ink/70">{c.body}</p>
          </div>
        </article>
      ))}
    </div>
  );
}
