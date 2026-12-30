import { useState } from "react";

import { addDays, addMonths, DAY_NAMES, dayNo, daysInMonth, firstOfMonth, longDay, monthText, weekday, type Day } from "@/lib/day";

import { Arrows } from "../bits";

/** A month of days gone by to pick from. `days` are filled, and what is still to come can't be picked. */
export function PastMonth({ days, today, tap }: { days: Day[]; today: Day; tap: (d: Day) => void }) {
  const [at, setAt] = useState(firstOfMonth(today));
  return (
    <div className="mon">
      <div className="arr">
        <Arrows names={["Month before", "Next month"]} back={() => setAt(addMonths(at, -1))} on={at < firstOfMonth(today) && (() => setAt(addMonths(at, 1)))}><b aria-live="polite">{monthText(at)}</b></Arrows>
      </div>
      <div className="mon-w" aria-hidden>{DAY_NAMES.map((n) => <span key={n}>{n[0]}</span>)}</div>
      <div className="mon-d" role="group" aria-label="Days">
        {Array.from({ length: daysInMonth(at) }, (_, i) => addDays(at, i)).map((d, i) => (
          <button key={d} type="button" style={i ? undefined : { gridColumn: weekday(d) + 1 }} aria-pressed={days.includes(d)} aria-label={longDay(d)} data-today={d === today} disabled={d > today} onClick={() => tap(d)}>{dayNo(d)}</button>
        ))}
      </div>
    </div>
  );
}
