import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { parseHttpsUrl } from "@/lib/safe-url";

// CampusConnect UI kit: black outlines, hard offset shadows, press-in on click.
// Every button, tag and panel in the app comes from here.

const tones = {
  paper: "bg-paper",
  pink: "bg-pink text-white",
  green: "bg-green",
  teal: "bg-teal",
  ink: "bg-ink text-white",
  lemon: "bg-lemon",
} as const;
export type Tone = keyof typeof tones;

const focus =
  "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-pink";

function buttonClass(tone: Tone, size: "md" | "lg", extra = "") {
  const sizing =
    size === "lg"
      ? "min-h-12 px-5 font-display text-xl tracking-wide"
      : "min-h-11 px-4 font-extrabold";
  return `press inline-flex items-center justify-center gap-2 rounded-xl border-[3px] border-ink shadow-brut ${sizing} ${tones[tone]} ${focus} ${extra}`;
}

type ButtonProps = ComponentProps<"button"> & {
  tone?: Tone;
  size?: "md" | "lg";
};
export function Button({
  tone = "paper",
  size = "md",
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(tone, size, className)}
      {...rest}
    />
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & {
  tone?: Tone;
  size?: "md" | "lg";
};
export function ButtonLink({
  tone = "paper",
  size = "md",
  className = "",
  ...rest
}: ButtonLinkProps) {
  return <Link className={buttonClass(tone, size, className)} {...rest} />;
}

/**
 * Link to an official page: https re-checked at render (data is validated at build, but links never
 * trust it alone), opens in a new tab without leaking the opener or referrer.
 */
export function ExternalLink({
  href,
  children,
  tone,
  className = "",
}: {
  href: string;
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  if (!parseHttpsUrl(href)) return null;
  const look = tone
    ? buttonClass(tone, "md", className)
    : `inline-flex min-h-11 items-center gap-1 font-semibold underline underline-offset-4 ${focus} ${className}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={look}>
      {children}
      {tone && <span aria-hidden>↗</span>}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function Tag({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`border-ink inline-flex items-center rounded-lg border-2 px-2 py-0.5 text-xs font-extrabold ${className}`}
    >
      {children}
    </span>
  );
}

export function Panel({
  as: As = "div",
  tone = "paper",
  className = "",
  children,
}: {
  as?: "div" | "li" | "section" | "p";
  tone?: Tone | "cream";
  className?: string;
  children: ReactNode;
}) {
  const bg = tone === "cream" ? "bg-cream" : tones[tone];
  return (
    <As
      className={`border-ink shadow-brut rounded-2xl border-[3px] ${bg} ${className}`}
    >
      {children}
    </As>
  );
}

export function SectionTitle({
  id,
  children,
}: {
  id?: string;
  children: ReactNode;
}) {
  return (
    <h2 id={id} className="font-display text-4xl tracking-wide sm:text-5xl">
      {children}
    </h2>
  );
}
