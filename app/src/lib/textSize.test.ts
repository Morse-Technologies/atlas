import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SMALLEST_TEXT_PX = 12;
const PX_PER_REM = 16;
const SOURCE = join(__dirname, "..");
const SIZE = /(?:text-\[|font-size:\s*|fontSize[=:]\s*[{"']*)(\d*\.?\d+)(px|rem)?/g;

function sourceFiles(): string[] {
  const names = readdirSync(SOURCE, { recursive: true, encoding: "utf8" });
  return names.filter((name) => /\.(tsx?|css)$/.test(name) && !/\.test\./.test(name));
}

function tooSmallIn(name: string): string[] {
  const matches = readFileSync(join(SOURCE, name), "utf8").matchAll(SIZE);
  return [...matches]
    .filter(([, size, unit]) => Number(size) * (unit === "rem" ? PX_PER_REM : 1) < SMALLEST_TEXT_PX)
    .map(([match]) => `${name}: ${match}`);
}

describe("text size", () => {
  it("never goes below 12px", () => {
    expect(sourceFiles().flatMap(tooSmallIn)).toEqual([]);
  });
});
