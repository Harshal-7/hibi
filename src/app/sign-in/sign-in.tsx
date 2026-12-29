"use client";

import { useActionState } from "react";

import { Mark } from "@/components/logo";
import { Picture } from "@/components/picture";
import { signIn, type SignInState } from "@/lib/auth/actions";
import { minuteOf } from "@/lib/day";
import { lightAt, LOOK } from "@/lib/look";

/** The lock: the picture, the passphrase, nothing about what is inside. */
export function SignIn({ next, problems, now }: { next: string; problems: string[]; now: number }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});
  return (
    <div className="device">
      <div className="app" data-scene={LOOK.scene} data-layout={LOOK.layout} data-letters={LOOK.letters} data-time={lightAt(minuteOf(now))} data-page="Lock">
        <span className="sat" />
        <Picture trip={{ total: 6, done: 0, page: "Lock", day: "" }} />
        <div className="scroll lk">
          <form className="lock glass" action={action}>
            <span className="logo"><Mark /><b>Hibi</b></span>
            <h1>Welcome back</h1>
            <input type="hidden" name="next" value={next} />
            <label htmlFor="passphrase">Passphrase</label>
            <input id="passphrase" name="passphrase" type="password" autoComplete="current-password" required autoFocus aria-describedby="problem" />
            <p id="problem" className="err" role="alert">{state.error}</p>
            <button type="submit" disabled={pending || problems.length > 0}>{pending ? "Opening…" : "Open"}</button>
            {problems.length > 0 && <div role="status"><b>Not set up yet</b><ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>}
          </form>
        </div>
      </div>
    </div>
  );
}
