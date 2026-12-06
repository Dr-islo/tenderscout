"use client";
import { useEffect, useMemo, useState, useCallback } from "react";
import { pdfText, readTender } from "@/lib/read";
import { Login2, Vault2, Profile, listFiles, clearFiles } from "@/lib/extra";
import { company as seedCo, MockPpraSource, Tender, Company, match, fmt, daysLeft, docStatus, extract, SAMPLE, Doc } from "@/lib/data";

const BASE = process.env.NEXT_PUBLIC_BASE || "";
type Stage = "Found" | "Preparing" | "Submitted" | "Won" | "Lost";
const STAGES: Stage[] = ["Found", "Preparing", "Submitted", "Won", "Lost"];
type Bid = { id: string; stage: Stage; amount?: number };
type View = "dash" | "feed" | "pipe" | "vault" | "agent" | "profile";
type Job = { id: string; tender: string; ref: string; docs: string[]; status: string; at: number };
type Ex = ReturnType<typeof extract> & { by?: string };

function useStore<T>(key: string, init: T) {
  const [v, setV] = useState<T>(init);
  const [ready, setReady] = useState(false);
  useEffect(() => { try { const s = localStorage.getItem(key); if (s) setV(JSON.parse(s)); } catch {} setReady(true); }, [key]);
  useEffect(() => { if (ready) localStorage.setItem(key, JSON.stringify(v)); }, [key, v, ready]);
  return [v, setV] as const;
}

export default function App() {
  const [user, setUser] = useStore<string | null>("ts.user", null);
  const [co, setCo] = useStore<Company>("ts.company", seedCo);
  const [bids, setBids] = useStore<Bid[]>("ts.bids", [{ id: "t3", stage: "Preparing" }, { id: "t7", stage: "Submitted", amount: 11_900_000 }]);
  const [jobs, setJobs] = useStore<Job[]>("ts.jobs", []);
  const [tenders, setTenders] = useState<Tender[]>([]);
  const [view, setView] = useState<View>("dash");
  const [sel, setSel] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { MockPpraSource.fetch().then(setTenders); }, []);
  const say = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(null), 2200); }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") { e.preventDefault(); setView("feed"); document.getElementById("q")?.focus(); }
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.metaKey || e.ctrlKey) return;
      const map: Record<string, View> = { "1": "dash", "2": "feed", "3": "pipe", "4": "vault", "5": "agent" };
      if (map[e.key]) setView(map[e.key]);
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);

  const scored = useMemo(() => tenders.map(t => ({ t, ...match(co, t) })).sort((a, b) => b.score - a.score), [tenders, co]);
  const expiring = co.docs.filter(d => daysLeft(d.expires) <= 30);

  const addBid = (id: string) => { if (!bids.find(b => b.id === id)) { setBids([...bids, { id, stage: "Found" }]); say("Added to pipeline"); } };
  const moveBid = (id: string, stage: Stage) => setBids(bids.map(b => b.id === id ? { ...b, stage } : b));

  const queueUpload = async (t: Tender) => {
    const w = window.open("about:blank", "_blank");
    const files = new Set(await listFiles());
    const job: Job & { co?: string } = { id: "job-" + Date.now().toString(36), tender: t.title, ref: t.ref, co: co.name, docs: t.required.filter(r => docStatus(co, r) === "have" && files.has(r)), status: "queued", at: Date.now() };
    setJobs([job, ...jobs]);
    if (!bids.find(b => b.id === t.id)) setBids([...bids, { id: t.id, stage: "Preparing" }]);
    else moveBid(t.id, "Preparing");
    const url = `${BASE}/epads-sandbox/?job=${encodeURIComponent(JSON.stringify(job))}`;
    if (w) w.location.href = url; else window.open(url, "_blank");
    say(job.docs.length ? `Upload job sent: ${job.docs.length} files from your vault` : "No files in your vault yet. Attach PDFs in Document vault first");
  };

  if (!user) return <Login2 onIn={(e) => { const acc = (JSON.parse(localStorage.getItem("ts.accounts") || "[]") as { email: string; company: string }[]).find(x => x.email === e); const demo = e === "owner@alnoorbuilders.pk"; if (localStorage.getItem("ts.owner") !== e) { localStorage.setItem("ts.owner", e); clearFiles(); setCo(demo ? seedCo : { ...seedCo, name: acc?.company || "My Company", docs: [] }); setBids(demo ? bids : []); setJobs([]); } setUser(e); }} />;

  const titles: Record<View, [string, string]> = {
    dash: ["Dashboard", "6 December 2026"], feed: ["Tender radar", `${tenders.length} open tenders from ${MockPpraSource.name}`],
    pipe: ["Bid pipeline", "Drag cards between stages"], vault: ["Document vault", `${co.docs.length} documents`], agent: ["EPADS assistant", "Fills uploads in your own Chrome. Never submits."], profile: ["Company profile", "Edit your company details"],
  };

  return (
    <div className="desk">
      <div className="win">
        <aside className="side">
          <div className="lights"><i /><i /><i /></div>
          <div className="brand"><div className="mark">T</div>TenderScout</div>
          <div className="grp">Workspace</div>
          {([["dash", "Dashboard", "1"], ["feed", "Tender radar", "2"], ["pipe", "Bid pipeline", "3"], ["vault", "Document vault", "4"], ["agent", "EPADS assistant", "5"], ["profile", "Company profile", "6"]] as [View, string, string][]).map(([v, l, k]) =>
            <button key={v} className={"nav" + (view === v ? " on" : "")} onClick={() => { setView(v); setSel(null); }}>
              {l}<kbd>{k}</kbd>
            </button>)}
          <div className="grp">Alerts</div>
          <button className="nav" onClick={() => setView("vault")}>Expiring docs<span className="n">{expiring.length}</span></button>
          <button className="nav" onClick={() => setView("pipe")}>Closing in 7 days<span className="n">{bids.filter(b => { const t = tenders.find(x => x.id === b.id); return t && daysLeft(t.closes) <= 7 && b.stage !== "Won" && b.stage !== "Lost"; }).length}</span></button>
          <div className="who"><b>{co.name}</b>{user} · <a onClick={() => setUser(null)} style={{ color: "var(--accent)", cursor: "pointer" }}>Sign out</a></div>
        </aside>
        <main className="main">
          <div className="bar">
            <h1>{titles[view][0]}</h1><span className="sub">{titles[view][1]}</span>
            <label className="search"><input id="q" placeholder="Search tenders, agencies..." value={q} onChange={e => { setQ(e.target.value); setView("feed"); }} /><kbd>⌘K</kbd></label>
          </div>
          <div className="body fade" key={view}>
            {view === "dash" && <Dash scored={scored} bids={bids} tenders={tenders} co={co} open={(id) => { setSel(id); setView("feed"); }} />}
            {view === "feed" && <Feed scored={scored} q={q} sel={sel} setSel={setSel} co={co} bids={bids} addBid={addBid} upload={queueUpload} say={say} />}
            {view === "pipe" && <Pipe bids={bids} tenders={tenders} move={moveBid} remove={(id) => { setBids(bids.filter(b => b.id !== id)); say("Removed from pipeline"); }} />}
            {view === "vault" && <Vault2 co={co} setCo={setCo} say={say} />}
            {view === "agent" && <Agent jobs={jobs} remove={(id) => { setJobs(jobs.filter(j => j.id !== id)); say("Upload job cancelled"); }} />}
            {view === "profile" && <Profile co={co} setCo={setCo} say={say} />}
          </div>
        </main>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Login({ onIn }: { onIn: (e: string) => void }) {
  const [e, setE] = useState("owner@alnoorbuilders.pk"); const [p, setP] = useState("demo1234");
  return <div className="desk"><form className="card pad auth fade" onSubmit={ev => { ev.preventDefault(); if (e && p) onIn(e); }}>
    <div className="brand" style={{ padding: "0 0 16px" }}><div className="mark">T</div>TenderScout</div>
    <h2>Win the tenders you actually qualify for.</h2>
    <p className="m">Matched PPRA and EPADS tenders, eligibility checked against your documents, uploads prepared for you.</p>
    <label>Work email</label><input className="f" value={e} onChange={x => setE(x.target.value)} />
    <label>Password</label><input className="f" type="password" value={p} onChange={x => setP(x.target.value)} />
    <button className="btn pri" style={{ width: "100%", marginTop: 16, padding: 8 }}>Sign in</button>
    <p className="m" style={{ marginTop: 12 }}>Demo account is pre-filled. Your EPADS password is never asked for or stored.</p>
  </form></div>;
}

const scoreColor = (s: number) => s >= 75 ? "var(--ok)" : s >= 50 ? "var(--warn)" : "var(--bad)";
const Score = ({ s }: { s: number }) => <div className="score" style={{ ["--s" as string]: s, ["--c" as string]: scoreColor(s) } as React.CSSProperties}><span>{s}</span></div>;
const Due = ({ d }: { d: string }) => { const n = daysLeft(d); return <span className={"pill " + (n <= 3 ? "p-bad" : n <= 7 ? "p-warn" : "p-n")}>{n < 0 ? "Closed" : n === 0 ? "Today" : `${n}d left`}</span>; };

function Dash({ scored, bids, tenders, co, open }: { scored: { t: Tender; score: number }[]; bids: Bid[]; tenders: Tender[]; co: Company; open: (id: string) => void }) {
  const strong = scored.filter(s => s.score >= 75);
  const done = bids.filter(b => b.stage === "Won" || b.stage === "Lost");
  const won = bids.filter(b => b.stage === "Won").length;
  const pipeVal = bids.filter(b => b.stage !== "Lost").reduce((a, b) => a + (tenders.find(t => t.id === b.id)?.value ?? 0), 0);
  const upcoming = bids.map(b => ({ b, t: tenders.find(t => t.id === b.id)! })).filter(x => x.t && x.b.stage !== "Won" && x.b.stage !== "Lost").sort((a, b) => daysLeft(a.t.closes) - daysLeft(b.t.closes));
  return <>
    <div className="kpis">
      <div className="card pad kpi"><div className="l">Strong matches</div><div className="v">{strong.length}</div><div className="h">score 75 or more</div></div>
      <div className="card pad kpi"><div className="l">In pipeline</div><div className="v">{bids.length}</div><div className="h">PKR {fmt(pipeVal)} total value</div></div>
      <div className="card pad kpi"><div className="l">Win rate</div><div className="v">{done.length ? Math.round(100 * won / done.length) + "%" : "-"}</div><div className="h">{won} won of {done.length} decided</div></div>
      <div className="card pad kpi"><div className="l">Docs expiring</div><div className="v" style={{ color: "var(--warn)" }}>{co.docs.filter(d => daysLeft(d.expires) <= 30).length}</div><div className="h">within 30 days</div></div>
    </div>
    <div className="cols">
      <div className="card"><div className="pad" style={{ paddingBottom: 4 }}><h2 className="sec">Best matches for {co.name}</h2></div>
        {scored.slice(0, 5).map(({ t, score }) => <div key={t.id} className="row click" onClick={() => open(t.id)}>
          <Score s={score} /><div className="grow"><div className="t">{t.title}</div><div className="m">{t.agency} · {t.city} · PKR {fmt(t.value)}</div></div><Due d={t.closes} /></div>)}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card"><div className="pad" style={{ paddingBottom: 4 }}><h2 className="sec">Deadlines</h2></div>
          {upcoming.length ? upcoming.map(({ b, t }) => <div key={b.id} className="row"><div className="grow"><div className="t">{t.title}</div><div className="m">{b.stage} · closes {t.closes}</div></div><Due d={t.closes} /></div>) : <div className="empty">Nothing in the pipeline yet</div>}
        </div>
        <div className="card"><div className="pad" style={{ paddingBottom: 4 }}><h2 className="sec">Vault health</h2></div>
          {co.docs.filter(d => daysLeft(d.expires) <= 30).map(d => <div key={d.type} className="row"><div className="grow"><div className="t">{d.type}</div><div className="m">expires {d.expires}</div></div>
            <span className={"pill " + (daysLeft(d.expires) < 0 ? "p-bad" : "p-warn")}>{daysLeft(d.expires) < 0 ? "Expired" : `${daysLeft(d.expires)}d`}</span></div>)}
        </div>
      </div>
    </div>
  </>;
}

type Scored = { t: Tender; score: number; reasons: { ok: boolean; text: string }[] };

function Feed({ scored, q, sel, setSel, co, bids, addBid, upload, say }: { scored: Scored[]; q: string; sel: string | null; setSel: (s: string) => void; co: Company; bids: Bid[]; addBid: (id: string) => void; upload: (t: Tender) => void; say: (m: string) => void }) {
  const [sector, setSector] = useState("All");
  const sectors = ["All", ...Array.from(new Set(scored.map(s => s.t.sector)))];
  const list = scored.filter(s => (sector === "All" || s.t.sector === sector) && (!q || (s.t.title + s.t.agency + s.t.ref + s.t.city).toLowerCase().includes(q.toLowerCase())));
  const cur = scored.find(s => s.t.id === (sel ?? list[0]?.t.id));
  return <div className="split">
    <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }}>
      <div className="chips">{sectors.map(s => <button key={s} className={"chip" + (s === sector ? " on" : "")} onClick={() => setSector(s)}>{s}</button>)}</div>
      <div className="card list">{list.length ? list.map(({ t, score }) =>
        <div key={t.id} className="row click" style={cur?.t.id === t.id ? { background: "var(--sel)" } : undefined} onClick={() => setSel(t.id)}>
          <Score s={score} /><div className="grow"><div className="t">{t.title}</div><div className="m">{t.agency} · {t.city}</div><div className="m mono">{t.ref}</div></div>
          <div style={{ textAlign: "right" }}><Due d={t.closes} /><div className="m" style={{ marginTop: 4 }}>PKR {fmt(t.value)}</div></div></div>) : <div className="empty">No tenders match &quot;{q}&quot;</div>}</div>
    </div>
    {cur && <Detail key={cur.t.id} s={cur} co={co} inPipe={!!bids.find(b => b.id === cur.t.id)} addBid={addBid} upload={upload} say={say} />}
  </div>;
}

function Detail({ s, co, inPipe, addBid, upload, say }: { s: Scored; co: Company; inPipe: boolean; addBid: (id: string) => void; upload: (t: Tender) => void; say: (m: string) => void }) {
  const { t } = s;
  const [tab, setTab] = useState<"check" | "extract">("check");
  const [text, setText] = useState(""); const [busy, setBusy] = useState(false);
  const [ex, setEx] = useState<Ex | null>(null);
  const [over, setOver] = useState(false);
  const required = ex?.docs.length ? ex.docs : t.required;
  const checks = required.map(r => ({ r, st: docStatus(co, r) }));
  const ready = checks.filter(c => c.st === "have").length;
  const criteria = [
    { k: `Turnover ≥ PKR ${fmt(t.minTurnover)}`, ok: co.turnover >= t.minTurnover, v: `PKR ${fmt(co.turnover)}` },
    { k: `${t.minYears}+ years in business`, ok: co.years >= t.minYears, v: `${co.years} years` },
    { k: `Sector: ${t.sector}`, ok: co.sectors.includes(t.sector), v: co.sectors.join(", ") },
  ];
  const run = async (body: string) => {
    if (!body.trim()) return; setBusy(true);
    const j = await readTender(body); setEx(j); say("Requirements extracted");
    setBusy(false);
  };
  const onFile = async (f: File) => {
    if (f.type === "application/pdf") {
      setBusy(true); const body = await pdfText(f); const j = await readTender(body); setEx(j); setText(body.slice(0, 3000)); setBusy(false);
      say("PDF read and extracted");
    } else { const body = await f.text(); setText(body); run(body); }
  };
  const pack = () => {
    const lines = [`BID PACK - ${t.ref}`, t.title, t.agency, `Closes: ${t.closes}`, `Bid security: PKR ${t.security.toLocaleString()}`, "", "Documents:", ...checks.map(c => `[${c.st === "have" ? "x" : " "}] ${c.r} - ${c.st}${c.st === "have" ? " (" + co.docs.find(d => d.type === c.r)?.number + ")" : ""}`), "", "Criteria:", ...criteria.map(c => `[${c.ok ? "x" : " "}] ${c.k} - ${c.v}`)];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain" })); a.download = `bidpack-${t.ref}.txt`; a.click();
    say("Bid pack downloaded");
  };
  return <div className="card pad fade" style={{ overflow: "auto" }}>
    <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
      <Score s={s.score} />
      <div className="grow"><div className="m mono">{t.ref} · {t.agency}</div><h2 style={{ margin: "2px 0 0", fontSize: 18, letterSpacing: "-.01em" }}>{t.title}</h2></div>
      <Due d={t.closes} />
    </div>
    <div className="reasons">{s.reasons.map((r, i) => <div key={i} className="rs"><i style={{ color: r.ok ? "var(--ok)" : "var(--bad)" }}>{r.ok ? "✓" : "✕"}</i>{r.text}</div>)}</div>
    <dl className="dl"><dt>Estimated value</dt><dd>PKR {t.value.toLocaleString()}</dd><dt>Bid security</dt><dd>PKR {t.security.toLocaleString()} ({((t.security / t.value) * 100).toFixed(1)}%)</dd><dt>Closing</dt><dd>{t.closes}, 11:00 AM</dd><dt>City</dt><dd>{t.city}</dd></dl>
    <div style={{ display: "flex", gap: 8, margin: "16px 0" }}>
      <button className="btn" onClick={() => addBid(t.id)} disabled={inPipe}>{inPipe ? "In pipeline" : "Add to pipeline"}</button>
      <button className="btn" onClick={pack}>Download bid pack</button>
      <button className="btn pri" onClick={() => upload(t)}>Upload to EPADS</button>
    </div>
    <div className="tabs" style={{ marginBottom: 12 }}><button className={tab === "check" ? "on" : ""} onClick={() => setTab("check")}>Eligibility</button><button className={tab === "extract" ? "on" : ""} onClick={() => setTab("extract")}>Read tender document</button></div>
    {tab === "check" ? <>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}><b>{ready}/{checks.length} documents ready</b><div className="bar-meter grow"><b style={{ width: `${100 * ready / checks.length}%` }} /></div>{ex && <span className="pill p-n">from extracted tender</span>}</div>
      {checks.map(c => <div key={c.r} className="row" style={{ padding: "7px 0" }}><div className="grow">{c.r}</div><span className={"pill " + (c.st === "have" ? "p-ok" : c.st === "expired" ? "p-warn" : "p-bad")}>{c.st === "have" ? "In vault" : c.st === "expired" ? "Expired" : "Missing"}</span></div>)}
      <h3 className="sec" style={{ marginTop: 14 }}>Criteria</h3>
      {criteria.map(c => <div key={c.k} className="row" style={{ padding: "7px 0" }}><div className="grow">{c.k}<div className="m">You: {c.v}</div></div><span className={"pill " + (c.ok ? "p-ok" : "p-bad")}>{c.ok ? "Met" : "Not met"}</span></div>)}
    </> : <>
      <div className={"drop" + (over ? " over" : "")} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}>
        Drop the tender PDF here, or <label style={{ color: "var(--accent)", cursor: "pointer" }}>choose a file<input type="file" accept=".pdf,.txt" hidden onChange={e => e.target.files?.[0] && onFile(e.target.files[0])} /></label>
      </div>
      <p className="m" style={{ margin: "10px 0 6px" }}>Or paste the notice text. <a style={{ color: "var(--accent)", cursor: "pointer" }} onClick={() => setText(SAMPLE)}>Use a sample CDA notice</a></p>
      <textarea className="paste" value={text} onChange={e => setText(e.target.value)} placeholder="INVITATION FOR BIDS..." />
      <button className="btn pri" style={{ marginTop: 8 }} disabled={busy || !text.trim()} onClick={() => run(text)}>{busy ? "Reading..." : "Extract requirements"}</button>
      {ex && <div className="card pad fade" style={{ marginTop: 12, boxShadow: "none", border: "1px solid var(--line)" }}>
        <dl className="dl"><dt>Deadline</dt><dd>{ex.deadline}</dd><dt>Bid security</dt><dd>{ex.security}</dd><dt>Min. turnover</dt><dd>{ex.turnover}</dd><dt>Method</dt><dd>{ex.method}</dd><dt>Required docs</dt><dd>{ex.docs.join(", ") || "None found"}</dd></dl>
        <button className="btn" style={{ marginTop: 10 }} onClick={() => setTab("check")}>See eligibility against these →</button>
      </div>}
    </>}
  </div>;
}

function Pipe({ bids, tenders, move, remove }: { bids: Bid[]; tenders: Tender[]; move: (id: string, s: Stage) => void; remove: (id: string) => void }) {
  const [over, setOver] = useState<Stage | null>(null);
  return <div className="board">{STAGES.map(st => {
    const items = bids.filter(b => b.stage === st);
    return <div key={st} className={"lane" + (over === st ? " over" : "")} onDragOver={e => { e.preventDefault(); setOver(st); }} onDragLeave={() => setOver(null)} onDrop={e => { move(e.dataTransfer.getData("id"), st); setOver(null); }}>
      <h3>{st}<span>{items.length}</span></h3>
      {items.map(b => { const t = tenders.find(x => x.id === b.id); if (!t) return null; return <div key={b.id} className="bc" draggable title="Drag to move. Double-click to remove." onDoubleClick={() => remove(b.id)} onDragStart={e => e.dataTransfer.setData("id", b.id)}>
        <button aria-label="Remove from pipeline" title="Remove" onClick={() => remove(b.id)} style={{ float: "right", border: 0, background: "var(--hover)", color: "var(--ink3)", borderRadius: 6, width: 24, height: 24, marginLeft: 8, fontSize: 15, lineHeight: "20px" }}>×</button>
        <div className="t" style={{ whiteSpace: "normal" }}>{t.title}</div><div className="m">{t.agency}</div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}><span className="m">PKR {fmt(t.value)}</span>{st !== "Won" && st !== "Lost" && <Due d={t.closes} />}</div>
      </div>; })}
      {!items.length && <div className="m" style={{ textAlign: "center", padding: 20 }}>Drop here</div>}
    </div>; })}</div>;
}

function Vault({ co, setCo, say }: { co: Company; setCo: (c: Company) => void; say: (m: string) => void }) {
  const [d, setD] = useState<Doc>({ type: "DRAP Licence", number: "", expires: "2027-12-31" });
  const types = ["CNIC (Proprietor)", "NTN Certificate", "GST / STRN", "PEC Licence (C-4)", "SECP Incorporation", "Income Tax Return 2025", "Bank Statement (6 mo)", "Experience Letters", "DRAP Licence", "OEM Authorization"];
  return <div className="cols">
    <div className="card">{[...co.docs].sort((a, b) => daysLeft(a.expires) - daysLeft(b.expires)).map(x => { const n = daysLeft(x.expires); return <div key={x.type} className="row">
      <div className="grow"><div className="t">{x.type}</div><div className="m mono">{x.number}</div></div>
      <div className="m">{n > 20000 ? "No expiry" : `Expires ${x.expires}`}</div>
      <span className={"pill " + (n < 0 ? "p-bad" : n <= 30 ? "p-warn" : "p-ok")}>{n < 0 ? "Expired" : n <= 30 ? `${n}d left` : "Valid"}</span>
      <button className="btn" onClick={() => { setCo({ ...co, docs: co.docs.filter(y => y.type !== x.type) }); say("Removed"); }}>Remove</button></div>; })}</div>
    <div className="card pad"><h2 className="sec">Add or renew a document</h2>
      <label className="m">Type</label><select className="f" value={d.type} onChange={e => setD({ ...d, type: e.target.value })}>{types.map(t => <option key={t}>{t}</option>)}</select>
      <label className="m" style={{ display: "block", marginTop: 10 }}>Number</label><input className="f" value={d.number} onChange={e => setD({ ...d, number: e.target.value })} placeholder="e.g. DRAP-DL-0912" />
      <label className="m" style={{ display: "block", marginTop: 10 }}>Expiry date</label><input className="f" type="date" value={d.expires} onChange={e => setD({ ...d, expires: e.target.value })} />
      <button className="btn pri" style={{ marginTop: 14 }} onClick={() => { setCo({ ...co, docs: [...co.docs.filter(y => y.type !== d.type), d] }); say(`${d.type} saved. Match scores updated.`); }}>Save to vault</button>
      <p className="m" style={{ marginTop: 12 }}>Adding a document re-scores every tender instantly. Try adding a DRAP Licence and watch the Sindh health tender move up.</p>
    </div>
  </div>;
}

function Agent({ jobs, remove }: { jobs: Job[]; remove: (id: string) => void }) {
  return <div className="cols">
    <div className="card"><div className="pad" style={{ paddingBottom: 4 }}><h2 className="sec">Upload jobs</h2></div>
      {jobs.length ? jobs.map(j => <div key={j.id} className="row"><div className="grow"><div className="t">{j.tender}</div><div className="m mono">{j.ref} · {j.docs.length} files</div></div>
        <span className="pill p-ok">Ready for your review</span>
        <a className="btn" href={`${BASE}/epads-sandbox/?job=${encodeURIComponent(JSON.stringify(j))}`} target="_blank" rel="noreferrer">Open</a>
        <button className="btn" onClick={() => remove(j.id)} aria-label="Cancel upload job">Cancel</button></div>) : <div className="empty">No jobs yet. Open a tender and press Upload to EPADS.</div>}
    </div>
    <div className="card pad"><h2 className="sec">How the assistant works</h2>
      <ol style={{ paddingLeft: 18, margin: 0, lineHeight: 1.8 }}>
        <li>You press Upload to EPADS. TenderScout writes a job.</li>
        <li>The local agent (<span className="mono">agent/epads_agent.py</span>) attaches to <b>your own</b> logged-in Chrome.</li>
        <li>It checks you are signed in, finds the tender by reference, and fills each upload slot from your vault.</li>
        <li>It stops before Submit and highlights the page. <b>You</b> review and submit.</li>
      </ol>
      <div className="log" style={{ marginTop: 14 }}>$ python agent/epads_agent.py --cdp http://localhost:9222<br />✓ attached to Chrome (your session)<br />✓ EPADS login detected, no password used<br />✓ tender found<br />✓ 6 files attached<br />■ stopped before Submit. Waiting for you.</div>
    </div>
  </div>;
}
