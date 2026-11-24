import { describe, expect, it } from "vitest";
import { splitReports } from "../src/splitReports";
describe("splitReports", () => {
  it("splits on blank lines and trims", () => {
    expect(splitReports("A banjir di sini.\nbaris dua\n\n\nB tanah runtuh\n   \nC")).toEqual(["A banjir di sini. baris dua", "B tanah runtuh"]);
  });
  it("returns nothing for empty input", () => { expect(splitReports("  \n\n ")).toEqual([]); });
});
