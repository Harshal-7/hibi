"use client";

import { monthName } from "@/lib/day";
import { leaveLine } from "@/lib/dom";
import { MOST, rupees } from "@/lib/planner/money";
import { leftOver } from "@/lib/planner/savings";

import { useApp, type View, type Words } from "./app-context";
import { BillForm } from "./bill-form";
import { Priv } from "./bits";
import { Icon } from "./icon";
import { MoneyAdd, MoneyMonth, moneyWords } from "./money";
import { Bills, billsWords } from "./money-bills";
import { Budget, budgetWords } from "./money-budget";
import { TargetForm } from "./money-budget-forms";
import { Road, Savings, savingsWords } from "./money-savings";
import { FirstVisit } from "./money-start";
import type { MoneyPart } from "./pages";
import { Tabs } from "./parts";

const TABS = [["month", "Month"], ["savings", "Savings"], ["bills", "Bills"], ["budget", "Budget"]] as const satisfies [MoneyPart, string][];
const WORDS: Partial<Record<string, (view: View) => Words>> = { savings: savingsWords, bills: billsWords, budget: budgetWords };
export const moneyPageWords = (view: View): Words => (WORDS[view.part ?? ""] ?? moneyWords)(view);

export function MoneyPages({ hello }: { hello: React.ReactNode }) {
  const { p, part, go } = useApp(), tabs = <Tabs label="Money" all={TABS} now={part as MoneyPart} pick={(x) => go("Money", x)} />;
  if (part === "month" && !p.flows.length) return <FirstVisit hello={hello} tabs={tabs} words={moneyWords} />;
  return <MoneyMonth hello={hello} tabs={tabs} picture={part === "savings" ? <Road /> : undefined}>{part === "savings" ? <Savings /> : part === "bills" ? <Bills /> : part === "budget" ? <Budget /> : undefined}</MoneyMonth>;
}

/** What plus adds on each part. */
export const MONEY_ADD: Record<MoneyPart, [string, (props: { onClose: () => void }) => React.ReactNode]> = { month: ["Add an amount", MoneyAdd], savings: ["Add an amount", MoneyAdd], bills: ["Add a bill", BillForm], budget: ["Save for something", TargetForm] };

/** In the first days of a month: whether what was left goes to the savings. A line over Today. */
export function MonthEnd() {
  const { p, date, today, hidden, change, toast } = useApp(), over = date === today ? leftOver(p, today) : null, { savings, asked } = p.profile.money;
  if (!over) return null;
  const { month, left } = over, answer = (e: React.MouseEvent, add: boolean) => {
    leaveLine(e);
    change([{ do: "money", asked: month.slice(0, 7), ...(add && { savings: Math.min(MOST, (savings ?? 0) + left) }) }]);
    if (add) toast(hidden ? "Added to your savings" : `${rupees(left)} added to your savings`, [{ do: "money", asked, savings }]);
  };
  return (
    <div className="heads teal m-over">
      <Icon name="piggy-bank" /><span><Priv as="i">{rupees(left)}</Priv> was left in {monthName(month)}. Add it to your savings?</span>
      <button type="button" onClick={(e) => answer(e, false)}><b>No</b></button><button type="button" onClick={(e) => answer(e, true)}><b>Add</b></button>
    </div>
  );
}
