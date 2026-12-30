"use client";

import type { View, Words } from "./app-context";

export const workWords = (_: View): Words => ["Work", "Applications, interviews, and what went well."];
export const WorkPage = ({ hello }: { hello: React.ReactNode }) => <div className="top"><div className="hello">{hello}</div></div>;
export const WorkAdd = (_: { onClose: () => void }): React.ReactNode => null;
