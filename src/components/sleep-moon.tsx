import { useId } from "react";

import { useGlide } from "./glide";

/** The seas of the moon and what is deeper in them, on a disc of 48 around 0 0. */
const SEAS = "M-15-35C-12-35.5-8.4-34.5-6-33C-3.6-31.5-1.2-28.7-.5-26C.2-23.3-.6-19.4-2-17C-3.4-14.6-7-13-9-11.5C-11-10-13.3-9.8-14-8C-14.7-6.3-14.2-3.2-13-1C-11.8 1.2-9 3-7 5C-5 7-2.1 8.5-1 11C.1 13.5.3 17.4-.5 20C-1.3 22.6-3.9 25.7-6 26.5C-8.1 27.3-11.2 26.2-13 25C-14.8 23.8-15.7 19.7-17 19.5C-18.3 19.3-19.3 23.2-21 24C-22.7 24.8-25.7 25.5-27 24.5C-28.3 23.5-27.7 20.4-29 18C-30.3 15.6-33.2 12.8-35 10C-36.8 7.2-39.3 4.3-40 1C-40.8-2.3-40.7-7-39.5-10C-38.3-13-34.9-15.2-33-17C-31.1-18.8-29.5-18.8-28-21C-26.5-23.2-26.2-27.7-24-30C-21.8-32.3-18-34.5-15-35ZM8-28C10.3-28.4 14.1-27.8 16-26.5C17.9-25.2 18.4-22.2 19.5-20C20.6-17.8 21.1-15.5 22.5-13.5C23.9-11.5 26.5-10.1 28-8C29.5-5.9 30.2-3.3 31.5-1C32.8 1.3 35.6 3.7 36 6C36.4 8.3 35.3 11.7 34 13C32.7 14.3 29.6 14.7 28 14C26.4 13.3 25.5 8.9 24.5 9C23.5 9.1 23.3 13.6 22 14.5C20.7 15.4 17.6 15.6 16.5 14.5C15.4 13.4 15.6 9.8 15.5 8C15.4 6.2 17.1 4.4 16 3.5C14.9 2.6 11.1 3.4 9 2.5C6.9 1.6 4.3-.1 3.5-2C2.8-3.9 4.7-6.7 4.5-9C4.3-11.3 2.9-13.5 2.5-16C2.1-18.5 1.1-22 2-24C2.9-26 5.7-27.6 8-28ZM-17-38.5Q-3-43.5 11-37.5Q-3-40-17-38.5ZM35.5-20A3.4 5 10 0 1 35.5-10A3.4 5 10 0 1 35.5-20Z";
const DEEP = "M-14-31C-12-31.2-8.7-30.3-7-29C-5.3-27.7-3.8-25-4-23C-4.2-21-6.2-18.2-8-17C-9.8-15.8-13-15.3-15-16C-17-16.7-19.3-19-20-21C-20.7-23-20-26.3-19-28C-18-29.7-16-30.8-14-31ZM11-14C12.7-14.3 16.2-13.7 18-12.5C19.8-11.3 21.7-8.8 22-7C22.3-5.2 21.5-2.5 20-1.5C18.5-.5 15-.4 13-1C11-1.6 8.8-3.3 8-5C7.2-6.7 7.5-9.5 8-11C8.5-12.5 9.3-13.8 11-14ZM-33-8C-31.5-9.5-28-9.8-26-9C-24-8.2-21.3-5.3-21-3C-20.7-.7-22.3 3.5-24 5C-25.7 6.5-29.2 6.8-31 6C-32.8 5.2-34.7 2.3-35 0C-35.3-2.3-34.5-6.5-33-8Z";
/** The part in shadow, when this much of the disc is lit: 0 is a new moon, 1 a full one. */
const shade = (lit: number) => `M0-48A48 48 0 0 0 0 48A${Math.abs(1 - 2 * lit) * 48} 48 0 0 ${lit > 0.5 ? 1 : 0} 0-48Z`;

/** The moon of a night: it is lit as far as someone slept. Without `lit` nobody knows, and it stays dark. */
export const Moon = ({ lit }: { lit: number | null }) => (
  <svg className="moon" data-dark={lit == null} viewBox="-48 -48 96 96" aria-hidden>
    <circle className="m-lit" r="48" />
    {lit != null && lit < 1 && <path className="m-shade" d={shade(lit)} />}
  </svg>
);
/** The same moon, large enough to see its face. */
export function BigMoon({ lit }: { lit: number }) {
  const light = useId(), at = useGlide(lit);
  return (
    <svg className="moon" viewBox="-48 -48 96 96" aria-hidden>
      <defs><radialGradient id={light} cx=".64" cy=".38" r=".7"><stop className="m-high" offset=".3" /><stop className="m-low" offset="1" /></radialGradient></defs>
      <circle r="48" fill={`url(#${light})`} />
      <path className="m-sea" d={SEAS} /><path className="m-deep" d={DEEP} />
      <g className="m-spot"><circle cx="-5" cy="36" r="1.9" /><circle cx="-14" cy="-3.5" r="1.7" /><circle cx="-26" cy="-4" r="1.2" /><circle cx="-31" cy="-14" r="1.1" /><path d="M-5 36L-15 25.5M-5 36L4.5 23M-5 36L10 34M-5 36L-17 38.5M-5 36L-2.5 20M-5 36L4 44" /></g>
      {at < 1 && <><path className="m-soft" d={shade(Math.max(0, at - 0.03))} /><path className="m-shade" d={shade(at)} /></>}
    </svg>
  );
}
