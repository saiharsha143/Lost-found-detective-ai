"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Bell, Check, CheckCircle2, CircleCheck, Clock3, Crosshair, Fingerprint, LoaderCircle, LockKeyhole, MapPin, MessageSquareLock, ScanSearch, ShieldCheck, Sparkles, TicketCheck, X } from "lucide-react";
import AppHeader from "./AppHeader";
import type { Dossier } from "@/lib/types";
import Image from "next/image";
import confetti from "canvas-confetti";
import { toast } from "sonner";
import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";

type MatchRecord = {
  id: string;
  imageScore: number;
  textScore: number;
  locationTimeScore: number;
  overallScore: number;
  status: string;
  lostItem: Dossier;
  foundItem: Dossier;
};
type Notice = { id: string; title: string; body: string; kind: string; createdAt: string };
const fallbackImage = "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=960&q=85";

function createHandoverCode(caseId: string) {
  const random = new Uint8Array(3);
  crypto.getRandomValues(random);
  const suffix = Array.from(random, (value) => value.toString(16).padStart(2, "0")).join("").toUpperCase();
  return `LF-${caseId.slice(-4)}-${suffix}`;
}

function RecoveryPass({ caseId, handoverCode, recovered }: { caseId: string; handoverCode: string; recovered: boolean }) {
  const timeline = [
    { title: "Reported", detail: `Case #${caseId}`, complete: true },
    { title: "AI matched", detail: "Evidence signals aligned", complete: true },
    { title: "Ownership verified", detail: "Private details confirmed", complete: true },
    { title: "Recovered", detail: recovered ? "Handover completed" : "Complete the checklist to close", complete: recovered },
  ];

  return <div className={`recovery-pass ${recovered ? "is-recovered" : ""}`}>
    <div className="pass-topline"><span><TicketCheck size={14} /> VERIFIED RECOVERY PASS</span><span className="pass-valid"><span className="live-dot" /> {recovered ? "CLOSED" : "VALID"}</span></div>
    <div className="pass-main">
      <div className="pass-code-block"><span className="pass-label">HANDOVER CODE</span><strong className="mono">{handoverCode}</strong><span>Show this pass at the agreed pickup.</span></div>
      <div className="pass-qr"><QRCodeSVG value={handoverCode} size={48} level="M" bgColor="#07110f" fgColor="#10b981" title={`Handover pass ${handoverCode}`} /></div>
    </div>
    <div className="pass-timeline">{timeline.map((item, index) => <div className={`timeline-step ${item.complete ? "complete" : ""}`} key={item.title}>
      <span className="timeline-marker">{item.complete ? <Check size={11} /> : index + 1}</span>
      {index < timeline.length - 1 && <span className="timeline-rail" />}
      <span className="timeline-copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
    </div>)}</div>
    <div className="pass-foot"><ShieldCheck size={12} /> Keep the code private until both parties meet.</div>
  </div>;
}

function Gauge({ value, label, icon: Icon }: { value: number; label: string; icon: typeof Crosshair }) {
  return <div className="gauge"><div className="gauge-ring" style={{ "--gauge-value": `${value * 3.6}deg` } as React.CSSProperties}><span><Icon size={13} /><strong>{value}%</strong></span></div><span className="gauge-label">{label}</span></div>;
}

export default function DashboardWorkspace({ initialMatches, initialCases, initialNotifications, initialCaseId }: { initialMatches: MatchRecord[]; initialCases: Dossier[]; initialNotifications: Notice[]; initialCaseId?: string }) {
  const [matches, setMatches] = useState(initialMatches);
  const initialMatch = initialMatches.find((match) => match.lostItem.caseId === initialCaseId || match.foundItem.caseId === initialCaseId);
  const [activeId, setActiveId] = useState(initialMatch?.id ?? initialMatches[0]?.id ?? "");
  const [modalOpen, setModalOpen] = useState(false);
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [sessionId, setSessionId] = useState("");
  const [verified, setVerified] = useState(false);
  const [contactEmail, setContactEmail] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checklist, setChecklist] = useState([false, false, false]);
  const [notices, setNotices] = useState(initialNotifications);
  const [handoverCode, setHandoverCode] = useState("");
  const [handoverMatchId, setHandoverMatchId] = useState("");
  const seenNotices = useRef(new Set(initialNotifications.map((notice) => notice.id)));
  const active = matches.find((match) => match.id === activeId) ?? matches[0];
  const activeCases = initialCases.filter((item) => !item.id || !matches.some((match) => [match.lostItem.id, match.foundItem.id].includes(item.id)));

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch("/api/notifications", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const data = await response.json() as { notifications: Notice[] };
        const newNotices = data.notifications.filter((notice) => !seenNotices.current.has(notice.id));
        for (const notice of newNotices) {
          seenNotices.current.add(notice.id);
          if (notice.kind === "match" || notice.title.toLowerCase().includes("match")) {
            toast.success(notice.title, { description: notice.body });
          }
        }
        setNotices(data.notifications);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
        console.warn("Could not refresh notifications.", error);
      }
    }, 15_000);
    return () => {
      window.clearInterval(timer);
      controller.abort();
    };
  }, []);

  async function beginVerification() {
    if (!active) return;
    setBusy(true); setVerifyError(""); setVerified(false); setContactEmail(""); setAnswers([]);
    try {
      const response = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ matchId: active.id, itemId: active.foundItem.id, action: "start" }) });
      const text = await response.text();
      const data = (text ? JSON.parse(text) : {}) as { sessionId?: string; questions?: string[]; error?: string };
      if (!response.ok || !data.sessionId || !data.questions) throw new Error(data.error || "Verification could not be started.");
      setSessionId(data.sessionId); setQuestions(data.questions); setAnswers(data.questions.map(() => "")); setModalOpen(true);
    } catch (error) { setVerifyError(error instanceof Error ? error.message : "Verification could not be started."); }
    finally { setBusy(false); }
  }

  async function submitAnswers() {
    if (!active) return;
    setBusy(true); setVerifyError("");
    try {
      const response = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ matchId: active.id, itemId: active.foundItem.id, sessionId, answers, action: "answer" }) });
      const text = await response.text();
      const data = (text ? JSON.parse(text) : {}) as { passed: boolean; contactEmail?: string | null; message?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "Verification request failed.");
      if (data.passed) {
        setHandoverCode(createHandoverCode(active.lostItem.caseId));
        setHandoverMatchId(active.id);
        setVerified(true);
        setContactEmail(data.contactEmail || "Contact information not provided");
        setMatches((current) => current.map((match) => match.id === active.id ? { ...match, status: "verified" } : match));
        toast.success("Ownership verified", { description: "Finder contact information unlocked. Arrange a safe handover." });
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          confetti({ particleCount: 48, spread: 54, startVelocity: 25, gravity: 0.85, origin: { y: 0.68 }, colors: ["#06B6D4", "#10B981", "#A5F3FC"], disableForReducedMotion: true });
        }
      }
      else setVerifyError(data.message || "Those answers did not match the private clues. Try again.");
    } catch (error) { setVerifyError(error instanceof Error ? error.message : "Verification request failed."); }
    finally { setBusy(false); }
  }

  async function markRecovered() {
    if (!active || checklist.some((done) => !done)) return;
    setBusy(true); setVerifyError("");
    try {
      const response = await fetch(`/api/match/${active.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "recover" }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not close the case.");
      setMatches((current) => current.map((match) => match.id === active.id ? { ...match, status: "recovered" } : match));
      toast.success("Case marked recovered", { description: "The handover timeline is complete." });
      setModalOpen(false);
    } catch (error) { setVerifyError(error instanceof Error ? error.message : "Could not close the case."); }
    finally { setBusy(false); }
  }

  return <main className="app-shell dashboard-shell">
    <div className="ambient ambient-one" /><AppHeader />
    <div className="dashboard-page page-width">
      <div className="dashboard-breadcrumb"><Link href="/">← Evidence room</Link><span>/</span><span>Investigation workspace</span></div>
      <div className="dashboard-title-row"><div><span className="eyebrow"><span className="live-dot" /> LIVE INVESTIGATION NETWORK</span><h1>Case <span className="headline-accent">workspace.</span></h1><p>Follow the evidence. Verify the owner. Bring it home.</p></div><span className="workspace-live"><span className="live-dot" /> NETWORK ONLINE <span className="mono">· {matches.length.toString().padStart(2, "0")} OPEN SIGNALS</span></span></div>
      <div className="workspace-grid">
        <aside className="case-sidebar glass-panel">
          <div className="sidebar-heading"><div><span className="eyebrow">YOUR INVESTIGATIONS</span><h2>Active cases <span>{activeCases.length + matches.length}</span></h2></div><button className="icon-button" aria-label="Case notifications"><Bell size={16} /><i className="notification-dot" /></button></div>
          <div className="case-list">
            {matches.map((match) => <button key={match.id} className={`case-list-item ${match.id === active?.id ? "selected" : ""}`} onClick={() => { setActiveId(match.id); setVerifyError(""); }}>
              <span className={`case-type-icon ${match.lostItem.status}`}><ScanSearch size={15} /></span><span className="case-list-copy"><strong>{match.lostItem.title}</strong><span>vs. {match.foundItem.title}</span><small className="mono">#{match.lostItem.caseId} · {match.overallScore}% SIGNAL</small></span><span className={`case-status-dot ${match.status}`} />
            </button>)}
            {matches.length === 0 && <div className="no-cases"><Crosshair size={18} /><span>No cross-matches yet.</span><small>New leads appear here automatically.</small></div>}
          </div>
          <div className="sidebar-divider" />
          <div className="sidebar-subhead"><span>RECENT NETWORK ALERTS</span><span className="live-dot" /></div>
          <div className="notification-list">{notices.slice(0, 4).map((notice) => <div className="notification-item" key={notice.id}><span className="notice-icon"><Sparkles size={13} /></span><div><strong>{notice.title}</strong><span>{notice.body}</span><small className="mono">{new Date(notice.createdAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</small></div></div>)}</div>
          <Link href="/report" className="sidebar-new-case"><span>+</span> Open a new case <ArrowUpRight size={14} /></Link>
        </aside>
        <section className="investigation-main">
          {active ? <>
            <div className="investigation-heading"><div><span className="eyebrow">POTENTIAL MATCH <span className="match-signal-pill"><Sparkles size={11} /> AI SIGNAL</span></span><h2>{active.lostItem.title} <span className="match-vs">×</span> {active.foundItem.title}</h2><p><MapPin size={13} /> {active.lostItem.location} <span className="meta-divider">·</span><Clock3 size={13} /> {Math.max(1, Math.round(Math.abs(new Date(active.lostItem.occurredAt).getTime() - new Date(active.foundItem.occurredAt).getTime()) / 3_600_000))}h apart</p></div><span className="match-id mono">#{active.lostItem.caseId}</span></div>
            <div className="comparison-panel glass-panel">
              <div className="comparison-label"><span>THE COMPARISON MATRIX</span><span className="mono">IMAGE · DESCRIPTION · PROXIMITY</span></div>
              <div className="comparison-images">
                {[{ item: active.lostItem, kind: "LOST REPORT" }, { item: active.foundItem, kind: "FOUND REPORT" }].map(({ item, kind }, index) => <div className="comparison-item" key={item.id}>
                  <Image src={item.imageUrl || fallbackImage} alt={item.title} fill sizes="(max-width: 760px) 45vw, 35vw" unoptimized /><span className={`comparison-tag ${index ? "found" : "lost"}`}>{kind}</span><div className="comparison-caption"><strong>{item.title}</strong><span className="mono">#{item.caseId}</span></div>
                </div>)}
                <span className="compare-connector"><span><Crosshair size={16} /></span></span>
              </div>
              <div className="match-gauges"><Gauge value={active.imageScore} label="IMAGE MATCH" icon={ScanSearch} /><span className="gauge-divider" /><Gauge value={active.textScore} label="TEXT MATCH" icon={Fingerprint} /><span className="gauge-divider" /><Gauge value={active.locationTimeScore} label="LOCATION / TIME" icon={MapPin} /><div className="overall-score"><span>OVERALL<br />CONFIDENCE</span><strong>{active.overallScore}<small>%</small></strong></div></div>
            </div>
            <div className="case-detail-grid">
              <div className="detail-card glass-panel"><span className="eyebrow">WHY THIS MATCH?</span><h3>Signals that line up.</h3><div className="signal-row"><span className="signal-icon cyan"><ScanSearch size={14} /></span><div><strong>Visual & detail similarity</strong><span>{active.imageScore}% visual attribute overlap detected</span></div><span className="signal-check"><Check size={13} /></span></div><div className="signal-row"><span className="signal-icon purple"><Fingerprint size={14} /></span><div><strong>Description semantics</strong><span>{active.textScore}% shared descriptive context</span></div><span className="signal-check"><Check size={13} /></span></div><div className="signal-row"><span className="signal-icon amber"><MapPin size={14} /></span><div><strong>Location & time proximity</strong><span>Both reported within the same campus area</span></div><span className="signal-check"><Check size={13} /></span></div></div>
              <div className="verification-card glass-panel"><div className="verify-card-head"><span className="verify-icon"><LockKeyhole size={16} /></span><span className="eyebrow">SECURE OWNERSHIP CHECK</span></div><h3>{active.status === "verified" ? "Owner verified." : active.status === "recovered" ? "Case reunited." : "One final clue."}</h3><p>{active.status === "verified" ? "Hidden details confirmed. Coordinate a safe handover." : active.status === "recovered" ? "This case has been closed as recovered." : "Answer private questions only the true owner can know."}</p>
                {active.status === "potential" ? <button className="button button-primary verify-button" onClick={() => void beginVerification()} disabled={busy}><MessageSquareLock size={15} />{busy ? "Preparing secure check…" : "Verify ownership"}<ArrowRight size={14} /></button> : active.status === "verified" ? <button className="button button-primary verify-button" onClick={() => { setVerified(true); setHandoverCode((current) => current || createHandoverCode(active.lostItem.caseId)); setHandoverMatchId(active.id); setModalOpen(true); setChecklist([false, false, false]); }}>Continue handover <ArrowRight size={14} /></button> : <span className="recovered-label"><CircleCheck size={15} /> VERIFIED & RECOVERED</span>}
                {verifyError && <p className="inline-error" role="alert">{verifyError}</p>}
              </div>
            </div>
            {(active.status === "verified" || active.status === "recovered") && handoverCode && handoverMatchId === active.id && <RecoveryPass caseId={active.lostItem.caseId} handoverCode={handoverCode} recovered={active.status === "recovered"} />}
          </> : <div className="empty-investigation glass-panel"><Crosshair size={27} /><h2>No active match selected</h2><p>When the network connects a lost and found report, its evidence appears here.</p><Link className="button button-primary" href="/report">Open a case <ArrowRight size={14} /></Link></div>}
        </section>
      </div>
      <footer className="dashboard-footer"><span><ShieldCheck size={13} /> PRIVATE CASE DATA IS NEVER SHARED PUBLICLY</span><span className="mono">DETECTIVE NETWORK · ENCRYPTED SESSION</span></footer>
    </div>
    <AnimatePresence>{modalOpen && active && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setModalOpen(false); }}>
      <motion.section className="verify-modal glass-panel" initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12 }}>
        <div className="modal-terminal-head"><span className="terminal-dots"><i /><i /><i /></span><span><LockKeyhole size={12} /> OWNERSHIP VERIFICATION · SECURE CHANNEL</span><button className="icon-button" aria-label="Close verification" onClick={() => setModalOpen(false)}><X size={17} /></button></div>
        <div className="modal-content">
          {!verified ? <><div className="modal-lock-icon"><Fingerprint size={22} /></div><span className="eyebrow">CLAIMANT AUTHENTICATION</span><h2>Prove you know the details.</h2><p className="modal-intro">Answer these private questions to unlock contact details. Answers are compared only with the finder’s hidden clues.</p>
            <div className="question-list">{questions.map((question, index) => <label className="question-field" key={question}><span><span className="mono">Q0{index + 1}</span> {question}</span><input value={answers[index] ?? ""} onChange={(event) => setAnswers(answers.map((answer, position) => position === index ? event.target.value : answer))} placeholder="Type your answer…" /></label>)}</div>
            {verifyError && <div className="form-error"><X size={14} />{verifyError}</div>}
            <button className="button button-primary modal-submit" onClick={() => void submitAnswers()} disabled={busy || answers.some((answer) => !answer.trim())}>{busy ? <LoaderCircle className="spinner" size={15} /> : <LockKeyhole size={15} />} {busy ? "Checking clues…" : "Submit private answers"} <ArrowRight size={14} /></button>
            <span className="modal-privacy"><ShieldCheck size={12} /> No contact details are revealed unless the answers pass.</span>
          </> : <motion.div className="unlock-state" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}><span className="unlock-badge"><CheckCircle2 size={26} /></span><span className="eyebrow">IDENTITY CONFIRMED</span><h2>Good instincts. It’s yours.</h2><p>The private clues match. You can now coordinate a safe handover.</p><RecoveryPass caseId={active.lostItem.caseId} handoverCode={handoverCode} recovered={active.status === "recovered"} /><div className="unlocked-contact"><span><ShieldCheck size={14} /> FINDER CONTACT · UNLOCKED</span><strong>{contactEmail}</strong></div><div className="handover-list"><span className="eyebrow">SAFE HANDOVER CHECKLIST</span>{["Agree on a public campus pickup point", "Confirm the item condition together", "Item is back with its owner"].map((item, index) => <label className="handover-check" key={item}><input type="checkbox" checked={checklist[index]} onChange={(event) => setChecklist(checklist.map((done, position) => position === index ? event.target.checked : done))} /><span className="check-box">{checklist[index] && <Check size={12} />}</span><span>{item}</span></label>)}</div><button className="button button-primary modal-submit" disabled={busy || checklist.some((done) => !done)} onClick={() => void markRecovered()}><CheckCircle2 size={15} />{busy ? "Closing case…" : "Mark item recovered"}<ArrowRight size={14} /></button>{verifyError && <div className="form-error">{verifyError}</div>}</motion.div>}
        </div>
      </motion.section>
    </motion.div>}</AnimatePresence>
  </main>;
}
