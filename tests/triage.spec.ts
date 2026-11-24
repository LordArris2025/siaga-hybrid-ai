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
  it("model can raise urgency by at most one level over the rules baseline", () => {
    const plain = "Kg Tok Bali: houses were damaged by the flood, 5 families have nowhere to live. They are hungry and need drinking water.";
    const base = ruleExtract(plain);
    const hallucinated = { ...base, urgency: 5 as const, vulnerable: ["elderly"] as const, needs: [...base.needs, "medical", "evacuate"] as typeof base.needs };
    const m = mergeWithRules(hallucinated as never, plain);
    expect(m.urgency).toBeLessThanOrEqual(base.urgency + 1);
    expect(m.unconfirmed).toEqual(expect.arrayContaining(["medical", "evacuate", "elderly"]));
  });
  it("discards model-only flags when there are too many to be credible", () => {
    const plain = "The water is slowly receding on Jalan Kuala, no injuries, they only need help cleaning mud after the flood.";
    const base = ruleExtract(plain);
    const model = { ...base, urgency: 2 as const, needs: ["evacuate", "medical", "food", "water", "shelter", "rescue"] as typeof base.needs };
    const m = mergeWithRules(model as never, plain);
    expect(m.needs).toEqual(base.needs);
    expect(m.unconfirmed).toEqual([]);
    expect(m.discarded).toBeGreaterThan(3);
  });
  it("repairs trailing commas in model JSON", () => {
    expect(parseJsonObject('{"needs": ["a", "b", ], "urgency": 3,}')).toEqual({ needs: ["a", "b"], urgency: 3 });
  });
  it("extracts place names after in/at and place words", () => {
    expect(ruleExtract("Mrs Siti is 8 months pregnant in Kampung Pahi and must go to a clinic.").location_text).toBe("Kampung Pahi");
    expect(ruleExtract("people stuck near Sekolah Rendah Pahi").location_text).toContain("Sekolah");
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
