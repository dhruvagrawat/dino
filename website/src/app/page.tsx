import { Crew } from "@/components/Crew";
import { Counter, Effects } from "@/components/Effects";
import { Footer } from "@/components/Footer";
import { Gallery } from "@/components/Gallery";
import { Header } from "@/components/Header";
import { HeroGame } from "@/components/HeroGame";
import { HowTo } from "@/components/HowTo";
import { Marquee } from "@/components/Marquee";
import { Worlds } from "@/components/Worlds";
import { site } from "@/lib/site";

function SectionTitle({ kicker, jp, children }: { kicker: string; jp: string; children: React.ReactNode }) {
  return (
    <div className="mb-12 flex items-end justify-between gap-6">
      <div>
        <p className="font-display text-xs uppercase tracking-[0.4em] text-pink" data-reveal>
          {kicker}
        </p>
        <h2 className="mt-3 font-display text-[clamp(2.2rem,6vw,5rem)] uppercase leading-[0.95] text-ink" data-reveal="wipe">
          {children}
        </h2>
      </div>
      <p className="hidden font-jp text-5xl leading-none text-white/10 sm:block" style={{ writingMode: "vertical-rl" }} aria-hidden>
        {jp}
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <div className="crt">
      <Effects />
      <Header />

      {/* HERO: a playable demo with the title on top */}
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden" aria-label="Voltbot">
        <HeroGame>
          <div className="absolute inset-x-0 top-[17%] px-5 sm:top-[19%] sm:px-10 lg:px-16">
            <p className="font-jp text-sm tracking-[0.3em] text-cyan sm:text-base">インディーゲーム ✦ neon arcade runner</p>
            <h1 className="mt-3 font-display text-[clamp(3.6rem,15vw,12rem)] leading-[0.85] text-ink" style={{ textShadow: "6px 6px 0 #000" }}>
              <span className="glitch" data-text="VOLTBOT">
                VOLT<span className="text-cyan">BOT</span>
              </span>
            </h1>
            <p className="mt-4 font-display text-sm tracking-[0.4em] text-ink/80 sm:text-xl">jump · dash · glow</p>
            <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
              <a href="#download" className="arcade bg-gold text-sm text-bg">
                ▶ get the game
              </a>
              <a href="#worlds" className="arcade bg-violet text-sm text-white">
                explore 6 worlds ↓
              </a>
            </div>
          </div>
          <p className="absolute right-4 top-[18%] hidden font-jp text-4xl leading-none text-white/20 lg:block" style={{ writingMode: "vertical-rl" }} aria-hidden>
            ボルトボット
          </p>
        </HeroGame>
      </section>

      <Marquee items={["jump", "dash", "glow", "6 worlds", "4 bots", "no ads", "no wifi", "100% offline"]} bg="#ffc933" fg="#0f0c24" tilt={-2} />

      {/* MANIFESTO */}
      <section className="relative mx-auto max-w-7xl px-5 py-28 sm:px-8">
        <div className="grid gap-16 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <div>
            <p className="font-display text-xs uppercase tracking-[0.4em] text-pink" data-reveal>
              the pitch
            </p>
            <h2 className="mt-4 font-display text-[clamp(2.4rem,6.5vw,5.5rem)] uppercase leading-[0.95]">
              <span className="block" data-reveal="wipe">No ads.</span>
              <span className="block text-cyan" data-reveal="wipe" style={{ ["--delay" as string]: ".12s" }}>No wifi.</span>
              <span className="block text-pink" data-reveal="wipe" style={{ ["--delay" as string]: ".24s" }}>No data.</span>
            </h2>
            <p className="mt-8 max-w-xl text-lg leading-relaxed text-ink/75" data-reveal style={{ ["--delay" as string]: ".3s" }}>
              Just you, a tiny robot and a neon night that never ends. {site.name} is a pixel-art endless runner made by one
              indie dev: tight controls, chiptune beats, close-call combos and six hand-built worlds, all running entirely on your
              phone.
            </p>
          </div>
          <div className="border-[3px] border-black bg-card p-6 font-display shadow-[10px_10px_0_#000]" data-reveal>
            <p className="flex items-center justify-between text-[11px] uppercase tracking-widest text-dim">
              <span>system status</span>
              <span className="text-green-400">● online · offline</span>
            </p>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
              {[
                ["worlds", 6, "text-cyan"],
                ["bots", 4, "text-pink"],
                ["paint jobs", 5, "text-gold"],
                ["power-ups", 3, "text-violet"],
                ["ads", 0, "text-ink"],
                ["data collected", 0, "text-ink"],
              ].map(([label, n, color]) => (
                <div key={label as string} className="border-l-4 border-line pl-3">
                  <dd className={`text-5xl ${color}`}>
                    <Counter to={n as number} />
                  </dd>
                  <dt className="mt-1 text-[10px] uppercase tracking-widest text-dim">{label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* WORLDS: pinned horizontal ride */}
      <div className="mx-auto max-w-7xl px-5 pt-10 sm:px-8">
        <SectionTitle kicker="the journey · scroll to travel →" jp="六つの世界">
          six worlds.
          <br />
          <span className="outline-text text-cyan">no brakes.</span>
        </SectionTitle>
      </div>
      <Worlds />

      <Marquee items={["lava forge", "frost peak", "sky bridge", "overdrive", "orbit", "neon city"]} bg="#ff4fd8" fg="#0f0c24" tilt={2} reverse dur={34} />

      {/* CREW: character select */}
      <section id="crew" className="relative mx-auto max-w-7xl scroll-mt-20 px-5 py-28 sm:px-8">
        <SectionTitle kicker="player select" jp="キャラ選択">
          choose your
          <br />
          <span className="text-pink">bot</span>
        </SectionTitle>
        <Crew />
      </section>

      {/* HOW TO PLAY */}
      <section id="how" className="relative scroll-mt-20 bg-[#0b0918] py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionTitle kicker="controls · learn in 5 seconds" jp="操作方法">
            how to <span className="text-gold">play</span>
          </SectionTitle>
          <HowTo />
          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              ["⚡", "Energy cells", "Grab them in arcs over obstacles. Every cell is points."],
              ["◆", "Power-ups", "Magnet, Shield and 2× Score. Catch the glowing boxes."],
              ["✦", "Close calls", "Skim past danger for a bonus. Chain them for more."],
            ].map(([icon, title, body], i) => (
              <div key={title} className="flex gap-4 border-l-4 border-cyan bg-card/60 p-5" data-reveal style={{ ["--delay" as string]: `${i * 0.1}s` }}>
                <span className="font-display text-2xl text-cyan">{icon}</span>
                <div>
                  <p className="font-display text-sm uppercase tracking-wider text-ink">{title}</p>
                  <p className="mt-1 text-sm text-ink/70">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SCREENS */}
      <section id="screens" className="relative scroll-mt-20 overflow-hidden py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <SectionTitle kicker="real screenshots · v4.1" jp="スクショ">
            from the <span className="text-cyan">road</span>
          </SectionTitle>
        </div>
        <Gallery />
      </section>

      {/* DOWNLOAD */}
      <section id="download" className="relative scroll-mt-20 overflow-hidden border-y-[3px] border-black bg-gradient-to-b from-[#2a1a5e] to-[#0f0c24] py-28">
        <div className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(#2ee6d633 2px, transparent 2px), linear-gradient(90deg, #2ee6d633 2px, transparent 2px)", backgroundSize: "56px 56px", transform: "perspective(500px) rotateX(55deg) translateY(30%) scale(2)", transformOrigin: "bottom" }} />
        <div className="relative mx-auto max-w-4xl px-5 text-center">
          <p className="font-jp text-cyan">スタート</p>
          <h2 className="mt-2 font-display text-[clamp(3rem,11vw,8rem)] leading-none text-ink" style={{ textShadow: "6px 6px 0 #000" }}>
            press <span className="text-gold">start</span>
            <span className="blink text-pink">_</span>
          </h2>
          <p className="mx-auto mt-6 max-w-lg text-lg text-ink/75">Free on Android. No account, no ads, no internet needed. Your progress lives on your phone.</p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <a href={site.apkUrl} className="arcade bg-cyan text-sm text-bg">
              ⬇ download apk
            </a>
            {site.playStoreUrl ? (
              <a href={site.playStoreUrl} target="_blank" rel="noopener" className="arcade bg-gold text-sm text-bg">
                ▶ google play
              </a>
            ) : (
              <span className="arcade cursor-default bg-card text-sm text-dim">google play · soon</span>
            )}
          </div>
          <p className="mx-auto mt-6 max-w-md text-xs text-dim">
            Android · v{site.appVersion} · {site.apkSize}. After downloading, open the file and allow installs from your browser when prompted.
          </p>
          <div className="mx-auto mt-14 grid max-w-2xl gap-3 text-left text-sm text-ink/75 sm:grid-cols-3">
            <a className="border-2 border-line bg-bg/60 p-4 hover:border-cyan" href={`mailto:${site.email}`}>
              <span className="block font-display text-[10px] uppercase tracking-widest text-dim">say hi</span>
              {site.email}
            </a>
            <a className="border-2 border-line bg-bg/60 p-4 hover:border-cyan" href={site.githubUser} target="_blank" rel="noopener">
              <span className="block font-display text-[10px] uppercase tracking-widest text-dim">github</span>
              @dhruvagrawat
            </a>
            <div className="border-2 border-line bg-bg/60 p-4">
              <span className="block font-display text-[10px] uppercase tracking-widest text-dim">made in</span>
              {site.location}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
