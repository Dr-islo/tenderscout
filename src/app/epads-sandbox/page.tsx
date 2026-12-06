"use client";
import { useEffect, useState } from "react";

type Job = { id: string; tender: string; ref: string; docs: string[]; co?: string };
const SLOTS = ["NTN Certificate", "GST / STRN", "PEC Licence (C-4)", "Income Tax Return 2025", "Bank Statement (6 mo)", "Experience Letters", "DRAP Licence", "OEM Authorization"];

export default function Sandbox() {
  const [job, setJob] = useState<Job | null>(null);
  const [filled, setFilled] = useState<string[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const p = new URLSearchParams(location.search).get("job");
    if (!p) return;
    const j: Job = JSON.parse(p); setJob(j);
    const steps: [number, () => void][] = [
      [400, () => setLog(l => [...l, "agent attached to your Chrome session"])],
      [900, () => setLog(l => [...l, "EPADS login detected (no password used)"])],
      [1400, () => setLog(l => [...l, `searched tender ${j.ref}: found`])],
    ];
    j.docs.forEach((d, i) => steps.push([1900 + i * 450, () => { setFilled(f => [...f, d]); setLog(l => [...l, `attached ${d}`]); }]));
    if (!j.docs.length) steps.push([1900, () => setLog(l => [...l, "no files in your vault for this tender"])]);
    steps.push([2100 + j.docs.length * 450, () => { setLog(l => [...l, "stopped before Submit. Your turn."]); setDone(true); }]);
    const ids = steps.map(([t, f]) => setTimeout(f, t));
    return () => ids.forEach(clearTimeout);
  }, []);
  const slots = job ? Array.from(new Set([...SLOTS.filter(s => job.docs.includes(s)), ...SLOTS])).slice(0, Math.max(6, job.docs.length)) : SLOTS.slice(0, 6);
  return <div style={{ minHeight: "100vh", background: "#eef1f4", color: "#1b2733", fontFamily: "Arial, Helvetica, sans-serif", fontSize: 13 }}>
    <div style={{ background: "#0b4a2e", color: "#fff", padding: "10px 24px", display: "flex", alignItems: "center", gap: 14 }}>
      <b style={{ fontSize: 16 }}>e-PADS Sandbox</b><span style={{ opacity: .8 }}>Practice environment for TenderScout demos. Not the government site.</span>
      <span style={{ marginLeft: "auto", background: "rgba(255,255,255,.15)", padding: "3px 10px", borderRadius: 3 }}>Signed in: {job?.co || "Your company"}</span>
    </div>
    <div style={{ maxWidth: 980, margin: "20px auto", display: "grid", gridTemplateColumns: "1fr 300px", gap: 16, padding: "0 16px" }}>
      <div style={{ background: "#fff", border: "1px solid #cfd6dd", borderRadius: 4 }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #cfd6dd", background: "#f6f8fa" }}><b>Bid Submission - Technical Envelope</b><div style={{ color: "#5b6875" }}>{job ? `${job.ref} · ${job.tender}` : "Open this page from TenderScout to load a job."}</div></div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}><tbody>
          {slots.map(s => { const ok = filled.includes(s); return <tr key={s} style={{ borderBottom: "1px solid #e6eaee", background: ok ? "#eefaf2" : undefined, transition: "background .25s" }}>
            <td style={{ padding: "10px 16px" }}>{s}</td>
            <td style={{ padding: "10px 16px", color: ok ? "#147a3d" : "#8a96a3", textAlign: "right" }}>{ok ? `✓ ${s.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.pdf` : "No file chosen"}</td></tr>; })}
        </tbody></table>
        <div style={{ padding: 16, display: "flex", gap: 10, alignItems: "center" }}>
          <button style={{ background: "#0b4a2e", color: "#fff", border: 0, padding: "8px 18px", borderRadius: 3, outline: done ? "3px solid #f0a24a" : "none", outlineOffset: 2 }} onClick={() => setLog(l => [...l, "submitted by you (sandbox)"])}>Submit Bid</button>
          {done && <span style={{ color: "#9a5a00", fontWeight: 600 }}>TenderScout filled {filled.length} files and stopped. Review, then submit yourself.</span>}
        </div>
      </div>
      <div style={{ background: "#0f1412", color: "#bfe8d6", borderRadius: 6, padding: 14, fontFamily: "ui-monospace, Menlo, monospace", fontSize: 12, lineHeight: 1.8, alignSelf: "start" }}>
        <div style={{ color: "#6fd3a8", marginBottom: 6 }}>TenderScout agent</div>
        {log.map((l, i) => <div key={i}>{i === log.length - 1 && done ? "■" : "✓"} {l}</div>)}
        {!done && job && <div style={{ opacity: .6 }}>…</div>}
      </div>
    </div>
  </div>;
}
