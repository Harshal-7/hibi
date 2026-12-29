import { redirect } from "next/navigation";

/** There is nothing to find outside the six pages. */
export default function NotFound() {
  redirect("/");
}
