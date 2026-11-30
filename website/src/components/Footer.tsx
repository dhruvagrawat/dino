import Link from "next/link";
import { PixelArt } from "./PixelArt";
import * as PX from "@/lib/pixels";
import { site } from "@/lib/site";

export function Footer() {
  return (
    <footer className="relative mt-auto overflow-hidden bg-[#07061a]">
      {/* a bot jogs along the ground line forever */}
      <div className="relative h-24 border-b-4 border-cyan shadow-[0_4px_24px_#2ee6d666]">
        <div className="footer-runner absolute bottom-0">
          <div className="relative run-frames">
            <PixelArt matrix={PX.VOLT.runA} palette={{ X: "#eeeaff", A: "#2ee6d6", E: "#2ee6d6" }} px={3} />
            <div className="absolute inset-0">
              <PixelArt matrix={PX.VOLT.runB} palette={{ X: "#eeeaff", A: "#2ee6d6", E: "#2ee6d6" }} px={3} />
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-display text-3xl tracking-widest text-ink">
              VOLT<span className="text-cyan">BOT</span>
            </p>
            <p className="mt-2 font-jp text-sm text-dim">インディーゲーム · メイド・イン・デリー</p>
            <p className="mt-3 text-sm text-dim">
              An indie game by <span className="text-ink">{site.author}</span> · {site.studio} · {site.location}
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-10 gap-y-2 font-display text-[11px] uppercase tracking-widest text-ink/70">
            <Link href="/privacy" className="hover:text-cyan">Privacy</Link>
            <Link href="/terms" className="hover:text-cyan">Terms</Link>
            <a href={site.github} target="_blank" rel="noopener" className="hover:text-cyan">Source</a>
            <a href={`mailto:${site.email}`} className="hover:text-cyan">Contact</a>
          </nav>
        </div>
        <p className="mt-10 border-t border-line pt-6 font-display text-[10px] uppercase tracking-widest text-dim/70">
          © {new Date().getFullYear()} {site.author} ({site.studio}) · no ads · no tracking · thanks for playing
        </p>
      </div>
    </footer>
  );
}
