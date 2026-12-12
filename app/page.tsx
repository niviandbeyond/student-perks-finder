import { redirect } from "next/navigation";

// shortcut: one region today; becomes a region picker when a second one exists.
export default function Home() {
  redirect("/victoria");
}
