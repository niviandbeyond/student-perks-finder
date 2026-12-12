import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Student Perks",
  description:
    "Free and discounted perks for uni students, with the steps to get each one and the catch.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-AU" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
