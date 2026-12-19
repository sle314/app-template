import { describe, expect, it } from "vitest";
import { nextCount } from "@/home/counter.helpers";

describe("nextCount", () => {
  it("adds one", () => {
    expect(nextCount(0)).toBe(1);
    expect(nextCount(41)).toBe(42);
  });
});
