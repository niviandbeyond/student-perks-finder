import type { Metadata } from "next";
import { SITE } from "@/lib/site-config";
import { Bangers } from "next/font/google";
import "./globals.css";

// Self-hosted at build by next/font, so no third-party font requests at runtime.
const bangers = Bangers({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bangers",
});

export const metadata: Metadata = {
  title: { default: SITE.name, template: `%s · ${SITE.name}` },
  description:
    "Free and discounted perks for uni students, with the steps to get each one and the catch.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-AU" className={`${bangers.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
