import { describe, expect, it } from "vitest";
import v from "./vectors.json";
import { luhn, validMyPhone, validNric } from "../src/privacy/validators";
import { scan } from "../src/privacy/regexScanner";
import { Vault } from "../src/privacy/vault";
import { leakCheck } from "../src/privacy/leakCheck";

describe("validators (shared vectors)", () => {
  it("nric", () => { v.nric_valid.forEach((x) => expect(validNric(x), x).toBe(true)); v.nric_invalid.forEach((x) => expect(validNric(x), x).toBe(false)); });
  it("phone", () => { v.phone_valid.forEach((x) => expect(validMyPhone(x), x).toBe(true)); v.phone_invalid.forEach((x) => expect(validMyPhone(x), x).toBe(false)); });
  it("card", () => { v.card_valid.forEach((x) => expect(luhn(x), x).toBe(true)); v.card_invalid.forEach((x) => expect(luhn(x), x).toBe(false)); });
});

describe("scanner + vault + leakCheck", () => {
  const text = "Siti Aminah (IC 900101-14-5678, tel 012-345 6789, siti@contoh.my) terperangkap di Kg Pahi.";
  it("detects fake-but-valid PII", () => {
    const types = scan(text).map((s) => s.type).sort();
    expect(types).toEqual(["EMAIL", "NRIC", "PHONE"]);
  });
  it("tokenises, masks registered names, restores locally", () => {
    const vault = new Vault(); vault.registerName("Siti Aminah");
    const clean = vault.sanitize(text);
    expect(clean).not.toMatch(/900101|012-345|siti@|Siti Aminah/i);
    expect(clean).toContain("[NRIC_1]");
    expect(vault.restore(clean)).toContain("900101-14-5678");
    expect(leakCheck(clean, vault).ok).toBe(true);
  });
  it("same value gets the same token", () => {
    const vault = new Vault();
    const a = vault.sanitize("IC 900101-14-5678"), b = vault.sanitize("ic 900101145678");
    expect(a.match(/\[NRIC_\d+\]/)![0]).toBe(b.match(/\[NRIC_\d+\]/)![0]);
  });
  it("leakCheck blocks raw payloads", () => {
    const vault = new Vault(); vault.registerName("Siti Aminah"); vault.sanitize(text);
    const r = leakCheck("Mangsa Siti Aminah, IC 900101-14-5678", vault);
    expect(r.ok).toBe(false); expect(r.findings.length).toBeGreaterThan(0);
  });
  it("leakCheck catches PII even if vault never saw it", () => {
    expect(leakCheck("hubungi 012-345 6789", new Vault()).ok).toBe(false);
  });
});

import { scanNames, validateModelNames } from "../src/privacy/nameScanner";
describe("free-text names", () => {
  it("finds titled and patronymic names", () => {
    expect(scanNames("Encik Ahmad Faizal bin Hassan terperangkap di Kampung Pahi")).toContain("Ahmad Faizal bin Hassan");
    expect(scanNames("puan Siti Aminah mengandung")).toContain("Siti Aminah");
    expect(scanNames("Dr Lim Wei Ming is at the clinic")).toContain("Lim Wei Ming");
    expect(scanNames("Rosli bin Abu sakit")).toContain("Rosli bin Abu");
  });
  it("does not treat places as names", () => {
    expect(scanNames("Encik Ali Kampung Pahi banjir")).toEqual(["Ali"]);
    expect(scanNames("Air naik di Taman Seri Murni dan Jalan Kuala")).toEqual([]);
  });
  it("keeps place names that contain a title word; does not absorb the title", () => {
    expect(scanNames("Kg Tok Bali, rumah roboh")).toEqual([]);
    expect(scanNames("Kampung Pak Ali banjir")).toEqual([]);
    expect(scanNames("Encik Ahmad Faizal bin Hassan sakit")).toEqual(["Ahmad Faizal bin Hassan"]);
  });
  it("vault masks unregistered titled names and leakCheck passes", () => {
    const v = new Vault();
    const clean = v.sanitize("Mak cik Zainab binti Omar dan Encik Ahmad Faizal terperangkap");
    expect(clean).not.toMatch(/Zainab|Omar|Ahmad|Faizal/);
    expect(clean).toMatch(/\[NAME_\d\]/);
    expect(leakCheck(clean, v).ok).toBe(true);
  });
  it("model names must appear verbatim", () => {
    expect(validateModelNames(["Ali", "Zorro", 5, "ali ", "a1"], "Ali sakit")).toEqual(["Ali"]);
  });
});

import { ruleExtract } from "../src/triage/rules";
import { parseCsv } from "../src/csv";
describe("regressions found with the sample pack", () => {
  it("'bantuan' is not 'tua'; 'tiada kecederaan' is not an injury", () => {
    const r = ruleExtract("Air surut perlahan di Jalan Kuala, tiada kecederaan, hanya perlukan bantuan membersihkan lumpur.");
    expect(r.vulnerable).toEqual([]); expect(r.needs).not.toContain("medical"); expect(r.urgency).toBeLessThanOrEqual(2);
  });
  it("catches informal and trapped-people wording", () => {
    expect(ruleExtract("tlg!! air naik skrg kt kg pahi.. 5 org atas bumbung. ada baby").urgency).toBe(5);
    expect(ruleExtract("nenek 80thn x boleh jln, air dah msk umah").urgency).toBe(5);
  });
  it("masks house-number addresses, card numbers keep spacing, 'Saya <Name>'", () => {
    const v = new Vault();
    const c = v.sanitize("Alamat: No 14, Jalan Melati 3, Taman Melati. Kad 4111 1111 1111 1111 untuk Saya Siti.");
    expect(c).toContain("[ADDRESS_1]"); expect(c).toContain("Taman Melati"); expect(c).toMatch(/\[CARD_1\] untuk/); expect(c).not.toMatch(/Siti|Melati 3/);
  });
});
describe("csv", () => {
  it("parses quoted fields and header", () => {
    expect(parseCsv('name,nric,special\n"Lim, Wei",810717-07-1189,"asma; ""berat"""\nAli,,\n')).toEqual([
      { name: "Lim, Wei", nric: "810717-07-1189", special: 'asma; "berat"' }, { name: "Ali", nric: "", special: "" }]);
  });
});
