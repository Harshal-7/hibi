import { useId } from "react";

import type { Light, Look } from "@/lib/look";

/** Where the sun or the moon stands over a small picture of one light, and over its quarter of the whole day. */
const SKY: Record<Light, { alone: string; inDay: string }> = {
  morning: { alone: "28 44", inDay: "30 45" },
  day: { alone: "60 21", inDay: "91 20" },
  evening: { alone: "90 44", inDay: "152 45" },
  night: { alone: "82 21", inDay: "215 21" },
};
export const DAY: Light[] = ["morning", "day", "evening", "night"];

/** The chosen picture's land and sky in a few shapes: in one light, or in all four from morning to night. */
export function Hours({ scene, lights }: { scene: Look["scene"]; lights: Light[] }) {
  const id = useId(), all = lights.length > 1, wide = all ? 244 : 116;
  // A stop of a gradient takes the colours of its own light, so one light runs into the next.
  const across = (name: string, colour: string) => <linearGradient id={`${id}${name}`}>{lights.map((l, i) => <stop key={l} className="tint" data-scene={scene} data-time={l} offset={(i + 0.5) / lights.length} stopColor={colour} />)}</linearGradient>;
  return (
    <svg className="hours" viewBox={`0 0 ${wide} 74`} preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        {across("top", "var(--sky1)")}{across("low", "var(--sky3)")}{across("far", "color-mix(in srgb,var(--ground) 45%,var(--sky3))")}{across("near", "var(--ground)")}
        <linearGradient id={`${id}fade`} x2="0" y2="1"><stop offset=".1" stopColor="#fff" stopOpacity="0" /><stop offset=".8" stopColor="#fff" /></linearGradient>
        <mask id={`${id}down`}><rect width={wide} height="74" fill={`url(#${id}fade)`} /></mask>
      </defs>
      <rect width={wide} height="74" fill={`url(#${id}top)`} />
      <rect width={wide} height="74" fill={`url(#${id}low)`} mask={`url(#${id}down)`} />
      {lights.map((l) => (
        <g key={l} className="tint" data-scene={scene} data-time={l} transform={`translate(${SKY[l][all ? "inDay" : "alone"]})`}>
          {l === "night" && <path d="M-22-8h.01M-33 6h.01M17-12h.01M22 7h.01M-14 15h.01M-46-10h.01" stroke="var(--sunc)" strokeWidth="2.2" strokeLinecap="round" />}
          <circle r="16" fill="var(--glow)" opacity={l === "night" ? 0.2 : 0.55} />
          <circle r="8.5" fill="var(--sunc)" />
          {l === "night" && <path d="M-3-2.5h.01M3.2.5h.01M-1.5 4h.01" stroke="var(--sky3)" strokeWidth="3.4" strokeLinecap="round" opacity=".32" />}
        </g>
      ))}
      <path d={all ? "M0 56C26 44 52 46 84 52S140 58 172 48S220 42 244 50V74H0Z" : "M0 54C18 44 34 45 54 51S92 54 116 44V74H0Z"} fill={`url(#${id}far)`} />
      <path d={all ? "M0 66C40 56 74 58 118 64S200 66 244 58V74H0Z" : "M0 64C26 55 50 57 72 62S102 64 116 59V74H0Z"} fill={`url(#${id}near)`} />
    </svg>
  );
}
