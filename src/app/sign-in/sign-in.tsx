"use client";

import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";

import { preloadLetters } from "@/components/letters";
import { Mark } from "@/components/logo";
import { Picture } from "@/components/picture";
import { signIn, type SignInState } from "@/lib/auth/actions";
import { minuteOf } from "@/lib/day";
import { lightOf, type Look } from "@/lib/look";
import { dress, skyAt } from "@/scene/scenes";

/** Without a connection the try fails here, not the whole page. */
const open: typeof signIn = async (before, form) => {
  try { return await signIn(before, form); } catch (e) {
    unstable_rethrow(e);
    return { error: "Hibi can’t be reached. Check your connection and try again." };
  }
};

/** The lock: the picture all around, the passphrase, nothing about what is inside. */
export function SignIn({ next, problems, now, look: chosen }: { next: string; problems: string[]; now: number; look: Look }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(open, {}), light = lightOf(chosen, minuteOf(now)), look: Look = { ...chosen, layout: "around" };
  const field = useRef<HTMLInputElement>(null), logo = <span className="logo"><Mark /><b>Hibi</b></span>;
  useEffect(() => { if (state.error) field.current?.focus(); }, [state]);
  preloadLetters(look.letters);
  return (
    <div className="device">
      <meta name="theme-color" content={skyAt(light)} />
      <div className="app" {...dress(look, light)} data-page="Lock">
        <span className="sat" />
        <Picture look={look} light={light} trip={{ total: 6, done: 2, page: "Lock", day: "" }} />
        <div className="scroll lk">
          {problems.length > 0 ? (
            <section className="lock glass">{logo}<h1>Not set up yet</h1><p>These are missing:</p><ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul></section>
          ) : (
            <form className="lock glass" action={action} aria-busy={pending}>
              {logo}
              <h1>Welcome back</h1>
              <input type="hidden" name="next" value={next} />
              <label htmlFor="passphrase">Passphrase</label>
              <input ref={field} id="passphrase" name="passphrase" type="password" autoComplete="current-password" required autoFocus aria-invalid={!!state.error} aria-describedby="problem" />
              <p id="problem" role="alert">{state.error}</p>
              <button type="submit" className="go" disabled={pending}>{pending ? "Opening…" : "Open"}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
