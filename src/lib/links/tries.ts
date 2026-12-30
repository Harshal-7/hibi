/**
 * Wrong keys from one address, in the memory of this server alone. A key can't be guessed (32 random bytes), so this
 * only keeps someone who tries anyway from waking up the database each time.
 */
const MOST = 10, WINDOW_MS = 15 * 60_000;
const wrong = new Map<string, { n: number; since: number }>();
const recent = (from: string, now: number) => { const x = wrong.get(from); return x && now - x.since < WINDOW_MS ? x : null; };

export const mayTry = (from: string, now = Date.now()) => (recent(from, now)?.n ?? 0) < MOST;
export function noteWrong(from: string, now = Date.now()): void {
  if (wrong.size > 1000) wrong.clear();
  const x = recent(from, now);
  wrong.set(from, { n: (x?.n ?? 0) + 1, since: x?.since ?? now });
}
