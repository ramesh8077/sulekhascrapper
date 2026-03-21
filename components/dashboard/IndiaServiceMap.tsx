"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import type { Feature, FeatureCollection } from "geojson";
import indiaGeo from "@/lib/data/india-geo.json";
import { INDIA_HUB_CITIES } from "@/lib/sulekhaServices";

const MAP_HEIGHT = 420;

export function IndiaServiceMap() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.getBoundingClientRect().width;
      setWidth(Math.max(0, Math.floor(w)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { outline, markers } = useMemo(() => {
    if (width < 40) return { outline: "", markers: [] as { x: number; y: number; name: string }[] };
    const fc = indiaGeo as FeatureCollection;
    const projection = geoMercator().fitSize([width, MAP_HEIGHT], fc);
    const path = geoPath(projection);
    const outlinePath = path(fc.features[0] as Feature) ?? "";
    const markers = INDIA_HUB_CITIES.map((c) => {
      const p = projection([c.lon, c.lat]);
      return { x: p?.[0] ?? 0, y: p?.[1] ?? 0, name: c.name };
    });
    return { outline: outlinePath, markers };
  }, [width]);

  return (
    <div
      ref={wrapRef}
      className="relative w-full rounded-3xl border border-white/15 bg-gradient-to-b from-slate-950 via-indigo-950/90 to-slate-950 overflow-hidden shadow-[0_24px_80px_-24px_rgba(34,211,238,0.35)]"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(56,189,248,0.12),transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgba(244,114,182,0.1),transparent_45%)]" />

      <div className="relative px-4 pt-5 pb-2">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-cyan-200/80 text-center">
          Coverage map
        </p>
        <p className="text-sm text-slate-400 text-center mt-1">
          Major metros where Sulekha-style listings are commonly scraped
        </p>
      </div>

      <svg
        width="100%"
        height={MAP_HEIGHT}
        viewBox={width > 0 ? `0 0 ${width} ${MAP_HEIGHT}` : "0 0 400 420"}
        className="block"
        role="img"
        aria-label="India map with major city markers"
      >
        <defs>
          <linearGradient id="indiaFill" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgb(34 211 238)" stopOpacity="0.35" />
            <stop offset="45%" stopColor="rgb(99 102 241)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="rgb(244 114 182)" stopOpacity="0.22" />
          </linearGradient>
          <filter id="glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {outline && (
          <path
            d={outline}
            fill="url(#indiaFill)"
            stroke="rgba(165,243,252,0.55)"
            strokeWidth={1.25}
            className="transition-opacity duration-500"
          />
        )}

        {markers.map((m) => (
          <g key={m.name} className="group">
            <circle
              cx={m.x}
              cy={m.y}
              r={14}
              fill="rgba(34,211,238,0.08)"
              className="animate-pulse"
              style={{ animationDuration: `${2.4 + (m.x % 7) * 0.1}s` }}
            />
            <circle
              cx={m.x}
              cy={m.y}
              r={5}
              fill="rgb(250 204 21)"
              stroke="rgb(254 249 195)"
              strokeWidth={1.5}
              filter="url(#glow)"
              className="cursor-default"
            >
              <title>{m.name}</title>
            </circle>
            <text
              x={m.x}
              y={m.y - 12}
              textAnchor="middle"
              className="fill-slate-200 text-[9px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              style={{ textShadow: "0 1px 4px rgb(15 23 42)" }}
            >
              {m.name}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
