"use client";

import type { View, Words } from "./app-context";
import { MoneyAdd, MoneyPage, moneyWords } from "./money";
import type { MoneyPart } from "./pages";

export const moneyPageWords = (view: View): Words => moneyWords(view);
export const MoneyPages = MoneyPage;
/** What plus adds on each part. */
export const MONEY_ADD: Record<MoneyPart, [string, (props: { onClose: () => void }) => React.ReactNode]> = { month: ["Add an amount", MoneyAdd], savings: ["Add an amount", MoneyAdd], bills: ["Add an amount", MoneyAdd], budget: ["Add an amount", MoneyAdd] };
/** In the first days of a month: whether what was left goes to the savings. A line over Today. */
export const MonthEnd = () => null;
