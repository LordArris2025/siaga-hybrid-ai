import { describe, expect, it } from "vitest";
import { ruleExtract, mergeWithRules, floorUrgency } from "../src/triage/rules";
import { parseJsonObject, validateReport } from "../src/triage/schema";

describe("rules", () => {
  const t = "Air naik pantas di Kampung Pahi, 12 orang terperangkap, ada bayi dan seorang warga emas. Perlu bot segera.";
  it("extracts hazard, people, vulnerable, needs", () => {
    const r = ruleExtract(t);
    expect(r.hazard).toBe("flood"); expect(r.people_affected).toBe(12);
    expect(r.vulnerable).toEqual(expect.arrayContaining(["infant", "elderly"]));
    expect(r.needs).toContain("rescue"); expect(r.urgency).toBe(5);
  });
  it("model cannot lower urgency under rule floor", () => {
    const model = { ...ruleExtract(t), urgency: 1 as const };
    expect(mergeWithRules(model, t).urgency).toBe(5);
  });
  it("floor is low for plain info", () => {
    expect(floorUrgency({ needs: [], vulnerable: [], people_affected: null, hazard: "flood" })).toBe(1);
  });
});

describe("schema", () => {
  it("parses fenced/prose-wrapped JSON", () => {
    expect(parseJsonObject('Ini:\n```json\n{"a":{"b":1}}\n```')).toEqual({ a: { b: 1 } });
  });
  it("rejects evidence_quote not in source", () => {
    expect(() => validateReport({ hazard: "flood", evidence_quote: "rekaan" }, "air naik")).toThrow();
  });
  it("sanitises out-of-range fields", () => {
    const r = validateReport({ hazard: "meteor", people_affected: -5, urgency: 9, needs: ["rescue", "x"], evidence_quote: "air naik" }, "Air naik di sini");
    expect(r.hazard).toBe("other"); expect(r.people_affected).toBeNull(); expect(r.urgency).toBe(3); expect(r.needs).toEqual(["rescue"]);
  });
});
