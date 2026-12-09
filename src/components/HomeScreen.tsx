"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, Fingerprint, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";
import type { Dossier } from "@/lib/types";
import AppHeader from "./AppHeader";
import EvidenceFeed from "./EvidenceFeed";
import RadarCard from "./RadarCard";

export default function HomeScreen({ items }: { items: Dossier[] }) {
  return <main className="app-shell">
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <AppHeader />
    <section className="hero-section page-width">
      <motion.div className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
        <span className="eyebrow hero-eyebrow"><span className="live-dot" /> AI-POWERED COMMUNITY DETECTIVE <span className="eyebrow-divider" /> CAMPUS NETWORK: ONLINE</span>
        <h1>Lost something?<br /><span className="headline-accent">We follow the clues.</span></h1>
        <p className="hero-intro">A sharper way to bring lost things home. Our AI connects the details, scans the distance, and helps the right people find each other.</p>
        <div className="hero-ctas">
          <Link href="/report?status=lost" className="button button-primary"><ScanSearch size={17} /> Report a lost item <ArrowRight size={15} /></Link>
          <Link href="/report?status=found" className="button button-secondary"><Sparkles size={16} /> I found something <ArrowUpRight size={15} /></Link>
        </div>
        <div className="hero-trust"><div className="avatar-stack"><span>A</span><span>M</span><span>J</span><span>+</span></div><span><strong>1,204 items</strong> reunited through better clues</span><span className="trust-divider" /><span className="privacy-note"><ShieldCheck size={14} /> Private until verified</span></div>
      </motion.div>
      <RadarCard items={items} />
      <a href="#evidence" className="scroll-cue"><ArrowDown size={13} /> SCROLL TO INVESTIGATE</a>
    </section>
    <section className="trust-strip page-width">
      <div className="trust-strip-label"><span className="strip-line" /> A LITTLE HELP FROM A LOT OF CLUES <span className="strip-line" /></div>
      <div className="trust-points"><span><ScanSearch size={15} /> Visual intelligence</span><span><Fingerprint size={15} /> Private ownership checks</span><span><ShieldCheck size={15} /> Community verified</span></div>
    </section>
    <div className="page-width"><EvidenceFeed items={items} /></div>
    <footer className="site-footer page-width"><Link href="/" className="brand footer-brand"><span className="brand-mark"><ScanSearch size={14} /></span><span>lost<span className="brand-amp">&</span>found<span className="brand-light">detective</span></span></Link><span>Clues stay private. Good things find their way home.</span><span className="mono">© 2026 · FIELD NOTES 001</span></footer>
  </main>;
}
