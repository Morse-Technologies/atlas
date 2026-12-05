import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE = join(__dirname, "..");
/** The word, or a delay worked out per item: both make siblings arrive one after another. */
const STAGGERED = /stagger|animationDelay: `\$\{/i;

function sourcesWithStagger(): string[] {
  const names = readdirSync(SOURCE, { recursive: true, encoding: "utf8" });
  return names
    .filter((name) => /\.(tsx?|css)$/.test(name) && !/\.test\./.test(name))
    .filter((name) => STAGGERED.test(readFileSync(join(SOURCE, name), "utf8")));
}

describe("motion", () => {
  it("never staggers: a block arrives as one piece", () => {
    expect(sourcesWithStagger()).toEqual([]);
  });
});
