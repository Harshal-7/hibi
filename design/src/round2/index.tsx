import { useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";

import { Hibi, type Spot } from "./app";

/**
 * The bar around the app: jump to a page, see it on a laptop or a phone, filled in or on the first visit.
 * `round2.html#bare&page=Money.bills&first` shows the app alone, for pictures and tests.
 */
const SPOTS: [string, Spot][] = [
  ["Today", { page: "Today" }], ["Calendar", { page: "Calendar" }], ["Work", { page: "Work" }], ["Money", { page: "Money", tab: "month" }], ["Savings", { page: "Money", tab: "savings" }], ["Bills", { page: "Money", tab: "bills" }], ["Budget", { page: "Money", tab: "budget" }],
  ["Settings", { page: "Settings", tab: "look" }], ["Reminders", { page: "Settings", tab: "reminders" }], ["Connected", { page: "Settings", tab: "connected" }], ["More", { page: "More" }],
];
const q = new URLSearchParams(location.hash.slice(1)), bare = q.has("bare");
const same = (a: Spot, b: Spot) => a.page === b.page && (a.tab ?? (a.page === "Money" ? "month" : a.page === "Settings" ? "look" : undefined)) === b.tab;

function Review() {
  const [spot, setSpot] = useState<Spot>(() => SPOTS.find(([name]) => name === q.get("page"))?.[1] ?? SPOTS[0][1]), [first, setFirst] = useState(q.has("first")), [phone, setPhone] = useState(q.has("phone")), [round, setRound] = useState(0), [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => { const see = () => setNarrow(innerWidth < 760); see(); addEventListener("resize", see); return () => removeEventListener("resize", see); }, []);
  useEffect(() => { document.title = `Hibi round 2: ${SPOTS.find(([, s]) => same(spot, s))?.[0] ?? spot.page}`; }, [spot]);
  const app = <Hibi key={`${first}${round}`} first={first} spot={spot} moved={setSpot} />;
  if (bare) return app;
  const at = SPOTS.findIndex(([, s]) => same(spot, s));
  return (
    <div className="review" data-phone={phone && !narrow}>
      <header>
        <nav aria-label="Pages to look at">{SPOTS.map(([name, s], i) => <button key={name} type="button" aria-pressed={i === at} onClick={() => setSpot(s)}>{name}</button>)}</nav>
        <select aria-label="Page to look at" value={at} onChange={(e) => setSpot(SPOTS[+e.target.value][1])}>{at < 0 && <option value={-1}>{spot.page}</option>}{SPOTS.map(([name], i) => <option key={name} value={i}>{name}</option>)}</select>
        <div role="group" aria-label="Data">{([[false, "Filled in"], [true, "First visit"]] as const).map(([x, name]) => <button key={name} type="button" aria-pressed={first === x} onClick={() => setFirst(x)}>{name}</button>)}</div>
        <div role="group" aria-label="Size" className="size">{([[false, "Laptop"], [true, "Phone"]] as const).map(([x, name]) => <button key={name} type="button" aria-pressed={phone === x} onClick={() => setPhone(x)}>{name}</button>)}</div>
        <button type="button" className="again" onClick={() => setRound(round + 1)}>Start again</button>
      </header>
      <main>{app}</main>
    </div>
  );
}
createRoot(document.getElementById("page")!).render(<Review />);
