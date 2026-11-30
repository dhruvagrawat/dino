import Link from "next/link";
import { PixelArt } from "./PixelArt";
import { HEAD } from "@/lib/sprites";

const NAV = [
  ["Worlds", "/#worlds"],
  ["Crew", "/#crew"],
  ["How to play", "/#how"],
  ["Screens", "/#screens"],
];

export function Header() {
  return (
    <header className="site-header fixed inset-x-0 top-0 z-50 border-b border-transparent transition-colors duration-300">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-8">
        <Link href="/" className="group flex items-center gap-3" aria-label="Voltbot home">
          <span className="grid h-10 w-10 place-items-center border-2 border-black bg-gradient-to-b from-[#2a1a5e] to-[#0f0c24] shadow-[3px_3px_0_#000] transition-transform group-hover:-rotate-6">
            <PixelArt matrix={HEAD} palette={{ X: "#eeeaff", A: "#2ee6d6", E: "#2ee6d6" }} px={2} />
          </span>
          <span className="font-display text-lg tracking-widest text-ink">
            VOLT<span className="text-cyan">BOT</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          {NAV.map(([label, href]) => (
            <Link key={href} href={href} className="group hidden px-3 py-2 font-display text-[11px] uppercase tracking-widest text-ink/70 transition-colors hover:text-cyan md:inline-block">
              <span className="opacity-0 transition-opacity group-hover:opacity-100">[</span> {label} <span className="opacity-0 transition-opacity group-hover:opacity-100">]</span>
            </Link>
          ))}
          <Link href="/#download" className="arcade ml-2 bg-gold px-4 py-2 text-[11px] text-bg">
            ▶ Get it
          </Link>
        </nav>
      </div>
    </header>
  );
}
