import { createHash } from "node:crypto";
import { Parser } from "htmlparser2";

const SKIP = new Set([
  "script",
  "style",
  "noscript",
  "template",
  "svg",
  "nav",
  "header",
  "footer",
  "aside",
  "form",
  "iframe",
]);
const BLOCK = new Set([
  "p",
  "div",
  "li",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "tr",
  "br",
  "section",
  "article",
  "main",
  "dd",
  "dt",
]);
export const MIN_TEXT_LENGTH = 200;

/** Readable page text, never executing anything. Prefers <main>/<article> when present. */
export function extractText(html: string): string {
  let skipDepth = 0;
  let mainDepth = 0;
  const all: string[] = [];
  const main: string[] = [];
  const parser = new Parser(
    {
      onopentag(name) {
        if (SKIP.has(name)) skipDepth++;
        if (name === "main" || name === "article") mainDepth++;
        if (BLOCK.has(name)) (mainDepth ? main : all).push("\n");
      },
      ontext(text) {
        if (skipDepth) return;
        all.push(text);
        if (mainDepth) main.push(text);
      },
      onclosetag(name) {
        if (SKIP.has(name)) skipDepth = Math.max(0, skipDepth - 1);
        if (name === "main" || name === "article")
          mainDepth = Math.max(0, mainDepth - 1);
      },
    },
    { decodeEntities: true },
  );
  parser.write(html);
  parser.end();
  const clean = (parts: string[]) =>
    parts
      .join(" ")
      .split("\n")
      .map((l) => l.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n");
  const mainText = clean(main);
  return mainText.length >= MIN_TEXT_LENGTH ? mainText : clean(all);
}

export function hashText(text: string): string {
  return `sha256:${createHash("sha256").update(text.normalize("NFC")).digest("hex")}`;
}
