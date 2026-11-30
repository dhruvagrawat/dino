"use client";

import { useState } from "react";
import { PixelArt } from "./PixelArt";
import * as PX from "@/lib/pixels";

const BOTS = [
  { id: "volt", name: "Volt", jp: "ボルト", role: "The Original", ability: "Balanced and reliable. The bot every run starts with.", cost: "Free", stats: { speed: 3, jump: 3, armor: 1, pull: 1 } },
  { id: "zip", name: "Zip", jp: "ジップ", role: "Sky Dancer", ability: "Jet boots: tap again mid-air for a double jump. Can even rescue a fall.", cost: "★ 600", stats: { speed: 4, jump: 5, armor: 1, pull: 1 } },
  { id: "brick", name: "Brick", jp: "ブリック", role: "The Wall", ability: "Heavy plating shrugs off one crash per run.", cost: "★ 1500", stats: { speed: 2, jump: 3, armor: 5, pull: 1 } },
  { id: "nova", name: "Nova", jp: "ノヴァ", role: "Magnet Mind", ability: "A built-in magnet pulls every nearby energy cell to it.", cost: "★ 3000", stats: { speed: 3, jump: 3, armor: 1, pull: 5 } },
] as const;

const SKINS = [
  { name: "Core", X: "#eeeaff", A: "#2ee6d6" },
  { name: "Toxic", X: "#a3ff4f", A: "#ff4fd8" },
  { name: "Sunset", X: "#ff8a3d", A: "#ffe14f" },
  { name: "Frost", X: "#6fd3ff", A: "#ffffff" },
  { name: "Gold", X: "#ffc933", A: "#ff5fd2" },
];

export function Crew() {
  const [sel, setSel] = useState(0);
  const [skin, setSkin] = useState(0);
  const bot = BOTS[sel];
  const sk = SKINS[skin];
  const sprites = PX.RUNNER_SPRITES[bot.id];
  const pal = { X: sk.X, A: sk.A, E: sk.A };

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
      {/* spotlight */}
      <div className="relative flex min-h-[420px] items-center justify-center overflow-hidden border-[3px] border-black bg-[#0b0918] shadow-[10px_10px_0_#000]" style={{ ["--c" as string]: sk.A }}>
        <div className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(circle at 50% 55%, ${sk.A}55, transparent 60%)` }} />
        <div className="absolute inset-0" style={{ backgroundImage: `repeating-conic-gradient(from 0deg at 50% 60%, ${sk.A}14 0deg 8deg, transparent 8deg 20deg)`, animation: "spin 40s linear infinite" }} />
        <p className="absolute left-4 top-3 font-jp text-6xl leading-none text-white/10 sm:text-8xl" aria-hidden>
          {bot.jp}
        </p>
        <p className="absolute right-4 top-4 font-display text-xs uppercase tracking-[0.3em]" style={{ color: sk.A }}>
          {bot.cost}
        </p>
        <div key={`${bot.id}-${skin}`} style={{ animation: "pop .45s cubic-bezier(.2,1.6,.4,1)" }}>
          <div className="relative float run-frames">
            <PixelArt matrix={sprites.runA} palette={pal} px={11} title={`${bot.name} in ${sk.name} paint`} />
            <div className="absolute inset-0">
              <PixelArt matrix={sprites.runB} palette={pal} px={11} />
            </div>
          </div>
        </div>
        <div className="absolute bottom-[14%] h-3 w-48 rounded-full blur-sm" style={{ background: `${sk.A}88` }} />
        {/* paint swatches */}
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2" role="radiogroup" aria-label="Paint job">
          {SKINS.map((s, i) => (
            <button
              key={s.name}
              role="radio"
              aria-checked={i === skin}
              aria-label={s.name}
              onClick={() => setSkin(i)}
              className="h-8 w-8 border-[3px] border-black transition-transform hover:-translate-y-1"
              style={{ background: `linear-gradient(135deg, ${s.X} 55%, ${s.A} 55%)`, outline: i === skin ? `3px solid ${s.A}` : "none", outlineOffset: 2 }}
            />
          ))}
        </div>
      </div>

      {/* select list + stats */}
      <div>
        <div className="grid grid-cols-4 gap-3">
          {BOTS.map((b, i) => (
            <button
              key={b.id}
              aria-pressed={i === sel}
              onClick={() => setSel(i)}
              className="brackets flex aspect-square items-center justify-center bg-card transition-colors hover:bg-[#221a52]"
              style={{ ["--c" as string]: i === sel ? sk.A : "#2f2868" }}
            >
              <PixelArt matrix={PX.RUNNER_SPRITES[b.id].runA} palette={i === sel ? pal : { X: "#6b63b0", A: "#8f89c9" }} px={3} title={b.name} />
            </button>
          ))}
        </div>

        <div key={bot.id} className="mt-8" style={{ animation: "slideIn .4s ease-out" }}>
          <p className="font-display text-xs uppercase tracking-[0.35em]" style={{ color: sk.A }}>
            {bot.role}
          </p>
          <h3 className="mt-1 flex items-baseline gap-4 font-display text-6xl uppercase text-ink sm:text-7xl">
            {bot.name}
            <span className="font-jp text-2xl text-dim">{bot.jp}</span>
          </h3>
          <p className="mt-3 max-w-md text-lg text-ink/80">{bot.ability}</p>
          <dl className="mt-6 space-y-3">
            {Object.entries(bot.stats).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[80px_1fr] items-center gap-3">
                <dt className="font-display text-[11px] uppercase tracking-widest text-dim">{k}</dt>
                <dd className="flex gap-1.5">
                  {Array.from({ length: 5 }, (_, j) => (
                    <span
                      key={j}
                      className="h-4 flex-1 border-2 border-black"
                      style={{ background: j < v ? sk.A : "#221a52", transition: `background .3s ${j * 60}ms`, boxShadow: j < v ? `0 0 12px ${sk.A}88` : "none" }}
                    />
                  ))}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 font-display text-[11px] uppercase tracking-widest text-dim">
            paint job: <span style={{ color: sk.A }}>{sk.name}</span> · 5 to collect in-game
          </p>
        </div>
      </div>
    </div>
  );
}
