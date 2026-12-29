import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { safeNext } from "@/lib/auth/device";
import { authSetupProblems, currentSession } from "@/lib/auth/session";

import { SignIn } from "./sign-in";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const next = safeNext((await searchParams).next), problems = authSetupProblems();
  if (!problems.length && (await currentSession())) redirect(next);
  return <SignIn next={next} problems={problems} now={new Date().getTime()} />;
}
