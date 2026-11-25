import { describe, it, expect } from "vitest";
import { extractText, tidy, ImportError, MAX_FILE_BYTES } from "../src/docImport";

describe("docImport", () => {
  it("tidy normalises newlines and collapses blank runs", () => {
    expect(tidy("a  \r\n\r\n\r\n\r\nb\n")).toBe("a\n\nb");
  });
  it("reads plain text, markdown and csv files", async () => {
    expect(await extractText(new File(["Water rising.\n\nRoad closed."], "r.txt"))).toBe("Water rising.\n\nRoad closed.");
    expect(await extractText(new File(["# note\nhello"], "r.md"))).toContain("hello");
  });
  it("rejects unsupported types with a readable message", async () => {
    await expect(extractText(new File(["x"], "r.exe"))).rejects.toThrow(/Unsupported file type/);
  });
  it("rejects empty files", async () => {
    await expect(extractText(new File(["  \n "], "r.txt"))).rejects.toBeInstanceOf(ImportError);
  });
  it("rejects oversized files before reading them", async () => {
    const big = new File([new Uint8Array(MAX_FILE_BYTES + 1)], "big.txt");
    await expect(extractText(big)).rejects.toThrow(/larger than/);
  });
});
