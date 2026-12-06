export type Doc = { type: string; number: string; expires: string };
export type Tender = {
  id: string; ref: string; agency: string; title: string; sector: string; city: string;
  value: number; security: number; closes: string; required: string[]; minTurnover: number; minYears: number;
};
export type Company = { name: string; city: string; sectors: string[]; turnover: number; years: number; docs: Doc[] };

export interface TenderSource { name: string; fetch(): Promise<Tender[]> }

export const company: Company = {
  name: "Al-Noor Builders & Suppliers", city: "Islamabad", sectors: ["Civil Works", "IT Equipment", "Furniture"],
  turnover: 85_000_000, years: 7,
  docs: [
    { type: "NTN Certificate", number: "4210-2283", expires: "2030-06-30" },
    { type: "GST / STRN", number: "3277876140", expires: "2027-06-30" },
    { type: "PEC Licence (C-4)", number: "PEC-C4-11832", expires: "2026-12-31" },
    { type: "SECP Incorporation", number: "0142231", expires: "2099-01-01" },
    { type: "Income Tax Return 2025", number: "TR-2025", expires: "2027-09-30" },
    { type: "Bank Statement (6 mo)", number: "HBL-1182", expires: "2026-11-30" },
    { type: "Experience Letters", number: "3 letters", expires: "2099-01-01" },
    { type: "CNIC (Proprietor)", number: "61101-xxxxxxx-1", expires: "2031-03-14" },
  ],
};

const T = (o: Partial<Tender> & Pick<Tender, "id" | "title">): Tender => ({
  ref: "", agency: "", sector: "", city: "", value: 0, security: 0, closes: "", required: [], minTurnover: 0, minYears: 0, ...o,
});

const seed: Tender[] = [
  T({ id: "t1", ref: "EPADS-2026-FED-11842", agency: "CDA Islamabad", title: "Repair & resurfacing of Service Road, Sector G-10", sector: "Civil Works", city: "Islamabad", value: 42_000_000, security: 840_000, closes: "2026-12-14", required: ["NTN Certificate", "GST / STRN", "PEC Licence (C-4)", "Income Tax Return 2025", "Bank Statement (6 mo)", "Experience Letters"], minTurnover: 50_000_000, minYears: 3 }),
  T({ id: "t2", ref: "EPADS-2026-FED-11907", agency: "Federal Board of Revenue", title: "Supply of 120 desktop computers and 20 laser printers", sector: "IT Equipment", city: "Islamabad", value: 31_500_000, security: 630_000, closes: "2026-12-11", required: ["NTN Certificate", "GST / STRN", "Income Tax Return 2025", "Experience Letters"], minTurnover: 20_000_000, minYears: 2 }),
  T({ id: "t3", ref: "EPADS-2026-FED-11766", agency: "Pakistan Railways (HQ)", title: "Office furniture for divisional HQ, Rawalpindi", sector: "Furniture", city: "Rawalpindi", value: 9_800_000, security: 196_000, closes: "2026-12-19", required: ["NTN Certificate", "GST / STRN", "Experience Letters"], minTurnover: 5_000_000, minYears: 1 }),
  T({ id: "t4", ref: "PPRA-PB-2026-4410", agency: "C&W Department Punjab", title: "Construction of boundary wall, Govt. Girls High School Attock", sector: "Civil Works", city: "Attock", value: 18_200_000, security: 364_000, closes: "2026-12-22", required: ["NTN Certificate", "PEC Licence (C-4)", "Experience Letters", "Bank Statement (6 mo)"], minTurnover: 15_000_000, minYears: 2 }),
  T({ id: "t5", ref: "EPADS-2026-FED-11990", agency: "NADRA", title: "Supply & installation of network switches and racks", sector: "IT Equipment", city: "Islamabad", value: 126_000_000, security: 2_520_000, closes: "2026-12-29", required: ["NTN Certificate", "GST / STRN", "Income Tax Return 2025", "Experience Letters", "OEM Authorization"], minTurnover: 150_000_000, minYears: 5 }),
  T({ id: "t6", ref: "SPPRA-2026-8812", agency: "Health Department Sindh", title: "Procurement of surgical disposables for DHQ hospitals", sector: "Medical Supplies", city: "Karachi", value: 55_000_000, security: 1_100_000, closes: "2026-12-16", required: ["NTN Certificate", "DRAP Licence", "Experience Letters"], minTurnover: 40_000_000, minYears: 3 }),
  T({ id: "t7", ref: "EPADS-2026-FED-12031", agency: "Islamabad Electric Supply Co.", title: "Renovation of IESCO complaint centre, F-8", sector: "Civil Works", city: "Islamabad", value: 12_400_000, security: 248_000, closes: "2026-12-09", required: ["NTN Certificate", "PEC Licence (C-4)", "Experience Letters"], minTurnover: 10_000_000, minYears: 2 }),
  T({ id: "t8", ref: "KPPRA-2026-3307", agency: "Elementary & Secondary Education KP", title: "Supply of student desks for 40 schools, Abbottabad", sector: "Furniture", city: "Abbottabad", value: 22_000_000, security: 440_000, closes: "2026-12-26", required: ["NTN Certificate", "GST / STRN", "Experience Letters", "Income Tax Return 2025"], minTurnover: 18_000_000, minYears: 2 }),
];

export const MockPpraSource: TenderSource = { name: "Mock PPRA / EPADS", fetch: async () => seed };

export const TODAY = new Date("2026-12-06");
export const daysLeft = (d: string) => Math.ceil((+new Date(d) - +TODAY) / 86_400_000);

export function docStatus(c: Company, type: string): "have" | "expired" | "missing" {
  const d = c.docs.find(x => x.type === type);
  if (!d) return "missing";
  return daysLeft(d.expires) < 0 ? "expired" : "have";
}

export function match(c: Company, t: Tender) {
  const reasons: { ok: boolean; text: string }[] = [];
  let s = 0;
  if (c.sectors.includes(t.sector)) { s += 35; reasons.push({ ok: true, text: `Your sector: ${t.sector}` }); }
  else reasons.push({ ok: false, text: `Outside your sectors (${t.sector})` });
  if (c.turnover >= t.minTurnover) { s += 25; reasons.push({ ok: true, text: `Turnover meets PKR ${fmt(t.minTurnover)} minimum` }); }
  else reasons.push({ ok: false, text: `Needs PKR ${fmt(t.minTurnover)} turnover` });
  const near = ["Islamabad", "Rawalpindi", "Attock", "Abbottabad"];
  if (t.city === c.city) { s += 15; reasons.push({ ok: true, text: "Same city" }); }
  else if (near.includes(t.city)) { s += 10; reasons.push({ ok: true, text: `${t.city} is within reach` }); }
  const have = t.required.filter(r => docStatus(c, r) === "have").length;
  s += Math.round(25 * have / t.required.length);
  const miss = t.required.length - have;
  reasons.push(miss ? { ok: false, text: `${miss} document${miss > 1 ? "s" : ""} missing or expired` } : { ok: true, text: "All required documents in vault" });
  if (c.years < t.minYears) s -= 15;
  return { score: Math.max(0, Math.min(100, s)), reasons };
}

export const fmt = (n: number) => n >= 1e7 ? `${(n / 1e7).toFixed(n % 1e7 ? 1 : 0)} Cr` : n >= 1e5 ? `${(n / 1e5).toFixed(1)} Lac` : n.toLocaleString();

export function extract(text: string) {
  const t = text.replace(/\s+/g, " ");
  const date = t.match(/(\d{1,2}[-/ .](?:\d{1,2}|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[-/ .,]+\d{4})/i)?.[1] ?? "Not found";
  const sec = t.match(/bid security[^.]*?((?:Rs\.?|PKR)\s?[\d,]+|\d+(?:\.\d+)?\s?%)/i)?.[1] ?? "Not found";
  const keys: Record<string, RegExp> = { "NTN Certificate": /\bNTN\b/i, "GST / STRN": /\b(GST|STRN|sales tax)\b/i, "PEC Licence (C-4)": /\bPEC\b/i, "Income Tax Return 2025": /tax return/i, "Bank Statement (6 mo)": /bank statement/i, "Experience Letters": /experience/i, "SECP Incorporation": /SECP|incorporat/i, "CNIC (Proprietor)": /CNIC/i, "DRAP Licence": /DRAP/i, "OEM Authorization": /OEM|manufacturer.{0,10}authori/i };
  const docs = Object.keys(keys).filter(k => keys[k].test(t));
  const turnover = t.match(/turnover[^.]*?((?:Rs\.?|PKR)\s?[\d,.]+\s?(?:million|M|Cr)?)/i)?.[1] ?? "Not stated";
  const method = /two[- ]envelope/i.test(t) ? "Single stage, two envelope" : /one[- ]envelope/i.test(t) ? "Single stage, one envelope" : "Not stated";
  return { deadline: date, security: sec, docs, turnover, method };
}

export const SAMPLE = `GOVERNMENT OF PAKISTAN - CAPITAL DEVELOPMENT AUTHORITY
INVITATION FOR BIDS (EPADS-2026-FED-11842)
Sealed bids are invited through EPADS under PPRA Rules from firms registered with PEC in category C-4 or above for "Repair & resurfacing of Service Road, Sector G-10". Procurement method: Single stage, two envelope.
Eligibility: Firms must be on Active Taxpayer List with valid NTN and GST/STRN registration, average annual turnover of Rs. 50 million in last 3 years, audited bank statement for last 6 months, income tax returns for last 3 years, and at least 3 experience letters of similar works.
Bid security of Rs. 840,000 in the form of CDR/Bank Draft shall accompany the bid.
Bids must reach EPADS by 14-12-2026 at 11:00 AM and will be opened the same day at 11:30 AM.`;
