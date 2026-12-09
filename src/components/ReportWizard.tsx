"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ImagePlus, MapPin, ScanLine, ShieldCheck, Sparkles, Upload, X } from "lucide-react";
import Image from "next/image";
import AppHeader from "./AppHeader";
import { toast } from "sonner";

const MapPicker = dynamic(() => import("./MapPicker"), { ssr: false, loading: () => <div className="map-loading">Loading OpenStreetMap…</div> });
type Analysis = { category?: string; brand?: string | null; color?: string | null; distinctMarks?: string | null; conciseDescription?: string; tags?: string[]; mode?: string };
const steps = ["VISUAL EVIDENCE", "LOCATION & TIME", "PRIVATE CLUE"];

export default function ReportWizard({ initialStatus = "lost" }: { initialStatus?: string }) {
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<"lost" | "found">(initialStatus === "found" ? "found" : "lost");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Accessories");
  const [brand, setBrand] = useState("");
  const [color, setColor] = useState("");
  const [distinctMarks, setDistinctMarks] = useState("");
  const [hiddenDetails, setHiddenDetails] = useState(["", "", ""]);
  const [imageData, setImageData] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [location, setLocation] = useState("Green Library · North entrance");
  const [coordinates, setCoordinates] = useState<[number, number]>([37.4275, -122.1697]);
  const [occurredAt, setOccurredAt] = useState(new Date().toISOString().slice(0, 16));
  const [contactEmail, setContactEmail] = useState("");
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ caseId: string; matches: { overallScore: number }[] } | null>(null);

  const imageLabel = useMemo(() => status === "lost" ? "last seen" : "found", [status]);
  async function onFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Choose an image file to continue."); return; }
    if (file.size > 5 * 1024 * 1024) { setError("Image must be smaller than 5 MB."); return; }
    setError("");
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the selected image."));
      reader.readAsDataURL(file);
    });
    setImageData(data);
    setImagePreview(data);
  }

  async function scanImage() {
    setScanning(true);
    setError("");
    try {
      const response = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ description, imageData }) });
      const data = await response.json() as Analysis & { error?: string };
      if (!response.ok) throw new Error(data.error || "Item scan failed.");
      setAnalysis(data);
      setCategory(data.category || category);
      setBrand(data.brand || brand);
      setColor(data.color || color);
      setDistinctMarks(data.distinctMarks || distinctMarks);
      if (data.conciseDescription && !description) setDescription(data.conciseDescription);
      if (!title && data.category) setTitle(`${data.color ? `${data.color} ` : ""}${data.category}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Item scan failed.");
    } finally { setScanning(false); }
  }

  async function submitReport() {
    if (status === "found" && hiddenDetails.filter((detail) => detail.trim()).length < 2) {
      setError("Add at least two private details so we can verify the true owner.");
      return;
    }
    if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
      setError("Enter a valid contact email address.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        status, title, description, category, brand, color, distinctMarks, hiddenDetails, aiTags: analysis?.tags ?? [], imageUrl: imageData || undefined,
        location, latitude: coordinates[0], longitude: coordinates[1], occurredAt: new Date(occurredAt).toISOString(), contactEmail,
      }) });
      const data = await response.json() as { item?: { caseId: string }; matches?: { overallScore: number }[]; error?: string };
      if (!response.ok || !data.item) throw new Error(data.error || "Could not create your case.");
      setResult({ caseId: data.item.caseId, matches: data.matches ?? [] });
      toast.success("Case submitted", { description: `Case #${data.item.caseId} is now in the detective network.` });
      if (data.matches?.length) {
        const bestMatch = Math.max(...data.matches.map((match) => match.overallScore));
        toast.success("Potential match detected", { description: `${data.matches.length} signal${data.matches.length > 1 ? "s" : ""} found · strongest match ${bestMatch}%.` });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create your case.");
    } finally { setSubmitting(false); }
  }

  function next() {
    if (step === 0 && (!title.trim() || !description.trim())) { setError("Add an item name and a short description to continue."); return; }
    if (step === 1 && !location.trim()) { setError("Add a location to continue."); return; }
    setError("");
    setStep(Math.min(2, step + 1));
  }

  return <main className="app-shell report-shell">
    <div className="ambient ambient-one" /><AppHeader />
    <div className="report-page page-width">
      <div className="report-breadcrumb"><Link href="/">← Evidence room</Link><span>/</span><span>Open a case</span></div>
      {result ? <motion.section className="success-panel glass-panel" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
        <div className="success-icon"><CheckCircle2 size={30} /></div><span className="eyebrow">CASE SUCCESSFULLY LOGGED</span><h1>Your clue is in the system.</h1>
        <p>Case <strong className="mono">#{result.caseId}</strong> is now being scanned against the evidence network.</p>
        {result.matches.length > 0 && <div className="report-match-alert"><Sparkles size={16} /><span><strong>{result.matches.length} potential signal{result.matches.length > 1 ? "s" : ""} detected.</strong> Highest confidence: {Math.max(...result.matches.map((match) => match.overallScore))}%</span></div>}
        <div className="success-actions"><Link href="/dashboard" className="button button-primary">Open case dashboard <ArrowRight size={15} /></Link><Link href="/" className="button button-secondary">Back to evidence room</Link></div>
      </motion.section> : <div className="report-layout">
        <section className="report-main">
          <div className="report-heading"><span className="eyebrow"><span className="section-square" /> COMMUNITY CASE INTAKE</span><h1>Every good lead<br />starts <span className="headline-accent">with a detail.</span></h1><p>Share what you know. Our detective network will connect the rest.</p></div>
          <div className="report-type-switch"><span>CASE TYPE</span><button className={status === "lost" ? "type-option selected lost-option" : "type-option"} onClick={() => setStatus("lost")}>I lost an item</button><button className={status === "found" ? "type-option selected found-option" : "type-option"} onClick={() => setStatus("found")}>I found an item</button></div>
          <div className="wizard-steps">{steps.map((label, index) => <div key={label} className={`wizard-step ${step === index ? "current" : ""} ${step > index ? "complete" : ""}`}><span className="step-number">{step > index ? <Check size={12} /> : `0${index + 1}`}</span><span>{label}</span>{index < 2 && <span className="step-connector" />}</div>)}</div>
          <div className="wizard-panel glass-panel">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -8 }} transition={{ duration: 0.18 }}>
                {step === 0 && <div className="wizard-body">
                  <div className="wizard-panel-title"><div className="wizard-panel-icon"><ScanLine size={17} /></div><div><h2>Show us what we’re looking for.</h2><p>Our vision scanner will help spot the details that matter.</p></div></div>
                  <label className={`upload-zone ${scanning ? "is-scanning" : ""}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void onFile(event.dataTransfer.files[0]); }}>
                    {imagePreview ? <><Image src={imagePreview} alt="Selected evidence preview" className="upload-image" fill sizes="(max-width: 760px) 90vw, 600px" unoptimized /><span className="upload-change"><Upload size={15} /> Replace photo</span></> : <><span className="upload-icon"><ImagePlus size={21} /></span><strong>Drop a photo or browse files</strong><span>Clear photos help us connect the clues faster.</span><span className="upload-format">JPG, PNG, WEBP · UP TO 5 MB</span></>}
                    <input type="file" accept="image/*" onChange={(event) => void onFile(event.target.files?.[0])} />
                    {scanning && <span className="laser-line" />}
                  </label>
                  <div className="form-grid">
                    <label className="form-field full-field"><span>ITEM NAME</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Olive canvas daypack" maxLength={100} /></label>
                    <label className="form-field full-field"><span>WHAT DOES IT LOOK LIKE?</span><textarea rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tell us what makes it yours — colors, details, anything distinctive." maxLength={800} /></label>
                    <label className="form-field"><span>CATEGORY</span><select value={category} onChange={(event) => setCategory(event.target.value)}>{["Accessories", "Electronics", "Drinkware", "Keys", "Clothing", "Documents", "Other"].map((item) => <option key={item}>{item}</option>)}</select></label>
                    <label className="form-field"><span>COLOR</span><input value={color} onChange={(event) => setColor(event.target.value)} placeholder="e.g. Olive green" maxLength={40} /></label>
                    <label className="form-field"><span>BRAND <em>OPTIONAL</em></span><input value={brand} onChange={(event) => setBrand(event.target.value)} placeholder="e.g. Topo Designs" maxLength={60} /></label>
                    <label className="form-field"><span>VISIBLE MARKS <em>OPTIONAL</em></span><input value={distinctMarks} onChange={(event) => setDistinctMarks(event.target.value)} placeholder="Patch, sticker, scuff..." maxLength={140} /></label>
                  </div>
                  <div className="scanner-actions"><span>{analysis ? <><CheckCircle2 size={14} /> AI scan complete · {analysis.mode === "gemini" ? "Gemini Vision" : "local assist"}</> : <><Sparkles size={14} /> AI can pre-fill item details</>}</span><button className="scan-button" onClick={() => void scanImage()} disabled={scanning}><Sparkles size={14} />{scanning ? "Scanning..." : "Scan details"}</button></div>
                </div>}
                {step === 1 && <div className="wizard-body">
                  <div className="wizard-panel-title"><div className="wizard-panel-icon"><MapPin size={17} /></div><div><h2>Pinpoint the last known location.</h2><p>Place a pin where you lost or found the item.</p></div></div>
                  <div className="map-frame"><MapPicker position={coordinates} onChange={(nextCoordinates) => { setCoordinates(nextCoordinates); setLocation(`Pinned location · ${nextCoordinates[0].toFixed(4)}, ${nextCoordinates[1].toFixed(4)}`); }} /></div>
                  <div className="map-coordinates"><span className="map-pin-small"><MapPin size={14} /></span><span className="mono">{coordinates[0].toFixed(4)}° N, {Math.abs(coordinates[1]).toFixed(4)}° W</span><span>OPENSTREETMAP</span></div>
                  <div className="form-grid location-fields">
                    <label className="form-field full-field"><span>LOCATION DESCRIPTION</span><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Building, room, landmark..." maxLength={120} /></label>
                    <label className="form-field full-field"><span>WHEN WAS IT {imageLabel.toUpperCase()}?</span><input type="datetime-local" value={occurredAt} onChange={(event) => setOccurredAt(event.target.value)} /></label>
                  </div>
                </div>}
                {step === 2 && <div className="wizard-body">
                  <div className="wizard-panel-title"><div className="wizard-panel-icon"><ShieldCheck size={17} /></div><div><h2>{status === "found" ? "Keep two details just between us." : "Share private owner-only details."}</h2><p>{status === "found" ? "The owner must know these hidden clues before contact details are unlocked." : "These private details can help verify your claim if a found report appears."}</p></div></div>
                  <div className="privacy-callout"><ShieldCheck size={16} /><span><strong>Private by design</strong>Your hidden clues are never shown on the public evidence card.</span></div>
                  <div className="hidden-clues">
                    {hiddenDetails.map((detail, index) => <label key={index} className="form-field"><span>PRIVATE CLUE 0{index + 1} <em>{status === "found" && index < 2 ? "REQUIRED" : "OPTIONAL"}</em></span><input value={detail} onChange={(event) => setHiddenDetails(hiddenDetails.map((current, position) => position === index ? event.target.value : current))} placeholder={["A small item inside a pocket", "A unique mark or repair", "Something only the owner would know"][index]} maxLength={160} /></label>)}
                  </div>
                  <label className="form-field contact-field"><span>YOUR EMAIL FOR SECURE HANDOVER</span><input type="email" required value={contactEmail} onChange={(event) => setContactEmail(event.target.value)} placeholder="you@example.com" /></label>
                </div>}
              </motion.div>
            </AnimatePresence>
            {error && <div role="alert" className="form-error"><X size={14} />{error}</div>}
            <div className="wizard-footer">{step > 0 ? <button className="button button-secondary" onClick={() => { setStep(step - 1); setError(""); }}><ArrowLeft size={15} /> Back</button> : <span className="wizard-footnote"><ShieldCheck size={13} /> Your contact stays hidden until verification.</span>}
              {step < 2 ? <button className="button button-primary" onClick={next}>Continue <ArrowRight size={15} /></button> : <button className="button button-primary" onClick={() => void submitReport()} disabled={submitting}><Sparkles size={15} />{submitting ? "Opening case…" : "Open my case"}<ArrowRight size={15} /></button>}
            </div>
          </div>
        </section>
        <aside className="report-preview">
          <div className="preview-sticky">
            <div className="preview-heading"><span className="eyebrow">LIVE CASE PREVIEW</span><span className="preview-live"><span className="live-dot" /> UPDATING</span></div>
            <article className="preview-card glass-panel">
              <div className="preview-image">{imagePreview ? <Image src={imagePreview} alt="Live dossier preview" fill sizes="315px" unoptimized /> : <div className="preview-empty"><ImagePlus size={24} /><span>YOUR EVIDENCE PHOTO</span></div>}<span className={`status-ribbon ${status}`}>{status}</span></div>
              <div className="preview-card-body"><span className="mono preview-case">#CASE-PENDING</span><span className="preview-category">{category}</span><h3>{title || "Your item name"}</h3><p>{description || "Your description will appear here as you add details to the case."}</p><div className="preview-location"><MapPin size={13} />{location}</div><div className="preview-score"><span><Sparkles size={12} /> MATCH SIGNAL</span><strong>AWAITING SCAN</strong></div><div className="confidence-track"><span style={{ width: "18%" }} /></div></div>
            </article>
            <div className="preview-lock"><ShieldCheck size={16} /><div><strong>Clues stay classified.</strong><span>Private answers are only shared during ownership checks.</span></div></div>
          </div>
        </aside>
      </div>}
    </div>
  </main>;
}
