"use client";

import { useMemo } from "react";
import type { SulekhaService } from "@/lib/sulekhaServices";

/** Solid fills — avoids Tailwind JIT missing dynamic gradient classes + clip-text bugs. */
const WORD_COLORS = [
  "#f472b6",
  "#22d3ee",
  "#fb923c",
  "#a3e635",
  "#c084fc",
  "#60a5fa",
  "#a78bfa",
  "#34d399",
  "#fb7185",
  "#38bdf8",
  "#facc15",
  "#f87171",
  "#4ade80",
  "#e879f9",
  "#2dd4bf",
  "#fbbf24",
] as const;

function hashRot(label: string, i: number) {
  let h = i * 17;
  for (let c = 0; c < label.length; c++) h = (h + label.charCodeAt(c) * 31) % 360;
  return (h % 19) - 9;
}

function pickColor(label: string, i: number) {
  let h = i * 131;
  for (let c = 0; c < label.length; c++) h = (h + label.charCodeAt(c) * 37) >>> 0;
  return WORD_COLORS[h % WORD_COLORS.length];
}

export function ServicesWordCloud({ services }: { services: SulekhaService[] }) {
  const items = useMemo(() => {
    return [...services]
      .map((s, idx) => ({
        label: s.label,
        weight: s.weight,
        key: `${s.slug}-${idx}`,
      }))
      .sort((a, b) => {
        const w = b.weight - a.weight;
        return w !== 0 ? w : a.label.localeCompare(b.label);
      });
  }, [services]);

  return (
    <div
      className="relative min-h-[280px] md:min-h-[340px] rounded-3xl border border-white/20 bg-gradient-to-r from-slate-900 via-indigo-950 to-fuchsia-950 p-5 md:p-7 overflow-hidden shadow-[0_24px_80px_-20px_rgba(99,102,241,0.45)]"
      aria-label="Sulekha service categories word map"
    >
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-64 w-64 rounded-full bg-fuchsia-500/20 blur-3xl" />

      <div className="relative flex flex-wrap content-center justify-center gap-x-2.5 gap-y-3 md:gap-x-3 md:gap-y-3.5 text-center">
        {items.map((item, i) => {
          const size =
            item.weight >= 5
              ? "text-base md:text-lg font-bold"
              : item.weight === 4
                ? "text-sm md:text-base font-semibold"
                : item.weight === 3
                  ? "text-xs md:text-sm font-semibold"
                  : "text-[0.7rem] md:text-xs font-medium";
          const rot = hashRot(item.label, i);
          const color = pickColor(item.label, i);
          return (
            <span
              key={item.key}
              className={`inline-block max-w-[min(100%,18rem)] leading-snug ${size}`}
              style={{
                color,
                transform: `rotate(${rot}deg)`,
                textShadow: "0 0 24px rgba(255,255,255,0.12)",
              }}
            >
              {item.label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
