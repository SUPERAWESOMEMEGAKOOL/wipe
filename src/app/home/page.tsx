import { redirect } from "next/navigation";

/** The home screen moved to the front page; old links still work. */
export default function OldHome() {
  redirect("/");
}
