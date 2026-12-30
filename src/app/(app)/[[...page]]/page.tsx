import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { Hibi } from "@/components/hibi";
import { pageAt } from "@/components/pages";
import { getDb, isDemo } from "@/db/client";
import { loadPlanner } from "@/db/planner";
import { requireSignedIn } from "@/lib/auth/session";

const pathOf = async (params: PageProps<"/[[...page]]">["params"]) => `/${((await params).page ?? []).join("/")}`;

export async function generateMetadata({ params }: PageProps<"/[[...page]]">): Promise<Metadata> {
  return { title: pageAt(await pathOf(params)) ?? undefined };
}

/** All the pages: the browser holds the whole planner, so moving between them needs no new request. Any other address leads to Today. */
export default async function AppPage({ params }: PageProps<"/[[...page]]">) {
  await requireSignedIn();
  if (!pageAt(await pathOf(params))) redirect("/");
  const [planner, jar] = await Promise.all([loadPlanner(getDb()), cookies()]);
  return <Hibi planner={planner} now={new Date().getTime()} hidden={jar.get("hibi_hide")?.value === "1"} demo={isDemo()} />;
}
