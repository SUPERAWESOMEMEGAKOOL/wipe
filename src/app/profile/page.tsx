import { redirect } from "next/navigation";

/** The profile became the Stats page; old links still work. */
export default function ProfilePage() {
  redirect("/stats");
}
