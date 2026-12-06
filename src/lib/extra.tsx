"use client";
import { useEffect, useState } from "react";
import { Company, Doc, daysLeft } from "./data";

/* ---------- accounts: SHA-256 hashed passwords in browser storage ---------- */
async function hash(s: string) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("tenderscout:" + s));
  return Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, "0")).join("");
}
type Acct = { email: string; company: string; pw: string };
const accts = (): Acct[] => { try { return JSON.parse(localStorage.getItem("ts.accounts") || "[]"); } catch { return []; } };

export function Login2({ onIn }: { onIn: (e: string) => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [e, setE] = useState("owner@alnoorbuilders.pk"); const [p, setP] = useState("demo1234"); const [c, setC] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { (async () => { if (!accts().length) localStorage.setItem("ts.accounts", JSON.stringify([{ email: "owner@alnoorbuilders.pk", company: "Al-Noor Builders & Suppliers", pw: await hash("demo1234") }])); })(); }, []);
  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault(); setErr(""); setBusy(true);
    const list = accts(); const h = await hash(p); const em = e.trim().toLowerCase();
    if (mode === "up") {
      if (!/^\S+@\S+\.\S+$/.test(em)) { setErr("Enter a valid email."); setBusy(false); return; }
      if (p.length < 6) { setErr("Password needs at least 6 characters."); setBusy(false); return; }
      if (list.find(a => a.email === em)) { setErr("That email already has an account. Sign in instead."); setBusy(false); return; }
      localStorage.setItem("ts.accounts", JSON.stringify([...list, { email: em, company: c || "My Company", pw: h }]));
      onIn(em);
    } else {
      const a = list.find(x => x.email === em);
      if (!a || a.pw !== h) { setErr("Wrong email or password."); setBusy(false); return; }
      onIn(em);
    }
  };
  return <div className="desk"><form className="card pad auth fade" onSubmit={submit}>
    <div className="brand" style={{ padding: "0 0 16px" }}><div className="mark">T</div>TenderScout</div>
    <h2>{mode === "in" ? "Win the tenders you actually qualify for." : "Create your company account"}</h2>
    <p className="m">Matched PPRA and EPADS tenders, eligibility checked against your documents, uploads prepared for you.</p>
    <div className="tabs" style={{ margin: "14px 0 4px" }}><button type="button" className={mode === "in" ? "on" : ""} onClick={() => { setMode("in"); setErr(""); }}>Sign in</button><button type="button" className={mode === "up" ? "on" : ""} onClick={() => { setMode("up"); setErr(""); setE(""); setP(""); }}>Create account</button></div>
    {mode === "up" && <><label>Company name</label><input className="f" value={c} onChange={x => setC(x.target.value)} placeholder="e.g. Khan Traders" /></>}
    <label>Work email</label><input className="f" value={e} onChange={x => setE(x.target.value)} placeholder="you@company.pk" />
    <label>Password</label><input className="f" type="password" value={p} onChange={x => setP(x.target.value)} placeholder="At least 6 characters" />
    {err && <p className="pill p-bad" style={{ marginTop: 12 }}>{err}</p>}
    <button className="btn pri" disabled={busy} style={{ width: "100%", marginTop: 16, padding: 8 }}>{mode === "in" ? "Sign in" : "Create account"}</button>
    <p className="m" style={{ marginTop: 12 }}>{mode === "in" ? "Demo: owner@alnoorbuilders.pk / demo1234. " : ""}Passwords are hashed (SHA-256). Your EPADS password is never asked for or stored.</p>
  </form></div>;
}

/* ---------- vault files: real files kept in IndexedDB ---------- */
function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => { const r = indexedDB.open("tenderscout", 1); r.onupgradeneeded = () => r.result.createObjectStore("files"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function putFile(k: string, f: File) { const d = await db(); await new Promise((res, rej) => { const t = d.transaction("files", "readwrite"); t.objectStore("files").put(f, k); t.oncomplete = () => res(null); t.onerror = () => rej(t.error); }); }
async function getFile(k: string): Promise<File | undefined> { const d = await db(); return new Promise(res => { const r = d.transaction("files").objectStore("files").get(k); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); }); }
async function delFile(k: string) { const d = await db(); d.transaction("files", "readwrite").objectStore("files").delete(k); }
export async function clearFiles() { const d = await db(); d.transaction("files", "readwrite").objectStore("files").clear(); }
export async function listFiles(): Promise<string[]> { const d = await db(); return new Promise(res => { const r = d.transaction("files").objectStore("files").getAllKeys(); r.onsuccess = () => res(r.result as string[]); r.onerror = () => res([]); }); }

export function Vault2({ co, setCo, say }: { co: Company; setCo: (c: Company) => void; say: (m: string) => void }) {
  const [d, setD] = useState<Doc>({ type: "DRAP Licence", number: "", expires: "2027-12-31" });
  const [file, setFile] = useState<File | null>(null);
  const [have, setHave] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const refresh = () => listFiles().then(k => setHave([...k])).catch(() => {});
  useEffect(() => { refresh(); }, []);
  const types = ["CNIC (Proprietor)", "NTN Certificate", "GST / STRN", "PEC Licence (C-4)", "SECP Incorporation", "Income Tax Return 2025", "Bank Statement (6 mo)", "Experience Letters", "DRAP Licence", "OEM Authorization"];
  const open = async (k: string) => { const f = await getFile(k); if (f) window.open(URL.createObjectURL(f), "_blank"); };
  const attach = async (k: string, f: File) => { await putFile(k, f); refresh(); say(`${f.name} stored for ${k}`); };
  const save = async () => {
    if (!file && !d.number.trim()) { say("Choose a file or enter the document number"); return; }
    const nd = { ...d, number: d.number.trim() || (file ? file.name : "-") };
    if (file) await putFile(d.type, file);
    setCo({ ...co, docs: [...co.docs.filter(y => y.type !== d.type), nd] }); setFile(null); setD({ ...d, number: "" }); await refresh();
    say(`${d.type} saved${file ? " with file" : ""}. Match scores updated.`);
  };
  return <div className="cols">
    <div className="card">{[...co.docs].sort((a, b) => daysLeft(a.expires) - daysLeft(b.expires)).map(x => { const n = daysLeft(x.expires); const f = have.includes(x.type); return <div key={x.type} className="row">
      <div className="grow"><div className="t">{x.type}</div><div className="m mono">{x.number}{f ? " · file attached" : ""}</div></div>
      <span className={"pill " + (n < 0 ? "p-bad" : n <= 30 ? "p-warn" : "p-ok")}>{n < 0 ? "Expired" : n <= 30 ? `${n}d left` : n > 20000 ? "No expiry" : "Valid"}</span>
      {f ? <button className="btn" onClick={() => open(x.type)}>View</button> : <label className="btn">Attach<input type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={e => e.target.files?.[0] && attach(x.type, e.target.files[0])} /></label>}
      <button className="btn" onClick={() => { delFile(x.type); setCo({ ...co, docs: co.docs.filter(y => y.type !== x.type) }); refresh(); say("Removed"); }}>Remove</button></div>; })}</div>
    <div className="card pad"><h2 className="sec">Add or renew a document</h2>
      <label className="m">Type</label><select className="f" value={d.type} onChange={e => setD({ ...d, type: e.target.value })}>{types.map(t => <option key={t}>{t}</option>)}</select>
      <label className="m" style={{ display: "block", marginTop: 10 }}>Number</label><input className="f" value={d.number} onChange={e => setD({ ...d, number: e.target.value })} placeholder="e.g. DRAP-DL-0912" />
      <label className="m" style={{ display: "block", marginTop: 10 }}>Expiry date</label><input className="f" type="date" value={d.expires} onChange={e => setD({ ...d, expires: e.target.value })} />
      <div className={"drop" + (over ? " over" : "")} style={{ marginTop: 12 }} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) setFile(f); }}>
        {file ? <b>{file.name} ({Math.round(file.size / 1024)} KB)</b> : <>Drop the scan here, or <label style={{ color: "var(--accent)", cursor: "pointer" }}>choose a file<input type="file" hidden accept=".pdf,.jpg,.jpeg,.png" onChange={e => e.target.files?.[0] && setFile(e.target.files[0])} /></label></>}
      </div>
      <button className="btn pri" style={{ marginTop: 14 }} onClick={save}>Save to vault</button>
      <p className="m" style={{ marginTop: 12 }}>Files are stored on this device (IndexedDB). Adding a document re-scores every tender instantly: try a DRAP Licence and watch the Sindh health tender move up.</p>
    </div>
  </div>;
}
export function Profile({ co, setCo, say }: { co: Company; setCo: (c: Company) => void; say: (m: string) => void }) {
  const [f, setF] = useState({ name: co.name, city: co.city, sectors: co.sectors.join(", "), turnover: String(co.turnover), years: String(co.years) });
  const all = ["Civil Works", "IT Equipment", "Furniture", "Medical Supplies"];
  const save = () => { setCo({ ...co, name: f.name.trim() || co.name, city: f.city.trim() || co.city, sectors: f.sectors.split(",").map(s => s.trim()).filter(Boolean), turnover: Number(f.turnover) || 0, years: Number(f.years) || 0 }); say("Profile saved. Match scores updated."); };
  return <div className="cols">
    <div className="card pad"><h2 className="sec">Company profile</h2>
      <label className="m">Company name</label><input className="f" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
      <label className="m" style={{ display: "block", marginTop: 10 }}>City</label><input className="f" value={f.city} onChange={e => setF({ ...f, city: e.target.value })} />
      <label className="m" style={{ display: "block", marginTop: 10 }}>Sectors (comma separated)</label><input className="f" value={f.sectors} onChange={e => setF({ ...f, sectors: e.target.value })} />
      <div className="chips" style={{ marginTop: 8 }}>{all.map(s => <button key={s} className={"chip" + (f.sectors.includes(s) ? " on" : "")} onClick={() => setF({ ...f, sectors: f.sectors.includes(s) ? f.sectors.split(",").map(x => x.trim()).filter(x => x && x !== s).join(", ") : [f.sectors, s].filter(Boolean).join(", ") })}>{s}</button>)}</div>
      <label className="m" style={{ display: "block", marginTop: 10 }}>Annual turnover (PKR)</label><input className="f" type="number" value={f.turnover} onChange={e => setF({ ...f, turnover: e.target.value })} />
      <label className="m" style={{ display: "block", marginTop: 10 }}>Years in business</label><input className="f" type="number" value={f.years} onChange={e => setF({ ...f, years: e.target.value })} />
      <button className="btn pri" style={{ marginTop: 14 }} onClick={save}>Save profile</button>
    </div>
    <div className="card pad"><h2 className="sec">How this is used</h2><p className="m">Sector, city, turnover and years in business drive every match score and eligibility check. Save and open the Tender radar to see scores change.</p></div>
  </div>;
}
