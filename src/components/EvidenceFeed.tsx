"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, MapPin, Search, Sparkles } from "lucide-react";
import Image from "next/image";
import type { Dossier } from "@/lib/types";

const filters = ["All evidence", "Lost", "Found"] as const;
const fallbackImage = "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=960&q=85";

export default function EvidenceFeed({ items }: { items: Dossier[] }) {
  const [filter, setFilter] = useState<(typeof filters)[number]>("All evidence");
  const [query, setQuery] = useState("");
  const visible = useMemo(() => items.filter((item) => {
    const matchesStatus = filter === "All evidence" || item.status === filter.toLowerCase();
    const haystack = `${item.title} ${item.description} ${item.location} ${item.category}`.toLowerCase();
    return matchesStatus && haystack.includes(query.toLowerCase());
  }), [filter, items, query]);

  return (
    <section className="evidence-section" id="evidence">
      <div className="section-heading">
        <div><span className="eyebrow"><span className="section-square" /> THE EVIDENCE ROOM</span><h2>Every clue, <span className="muted-heading">in one place.</span></h2><p>Live reports from your community. Your next lead could be here.</p></div>
        <div className="feed-controls">
          <div className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search evidence..." aria-label="Search evidence" /></div>
          <div className="filter-pills" role="group" aria-label="Filter evidence">{filters.map((item) => <button key={item} className={filter === item ? "filter-pill active" : "filter-pill"} onClick={() => setFilter(item)}>{item}</button>)}</div>
        </div>
      </div>
      {visible.length ? <motion.div className="evidence-grid" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}>
        {visible.map((item, index) => {
          const confidence = item.matchConfidence ?? 0;
          return <motion.article key={item.id} className="dossier-card glass-panel" variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} transition={{ duration: 0.35 }}>
            <div className="dossier-image-wrap">
              <Image src={item.imageUrl || fallbackImage} alt={item.title} className="dossier-image" fill sizes="(max-width: 760px) 90vw, 25vw" unoptimized />
              <span className={`status-ribbon ${item.status}`}>{item.status}</span>
              <span className="image-index mono">EVIDENCE 0{index + 1}</span>
              <span className="image-view-icon"><ArrowUpRight size={16} /></span>
            </div>
            <div className="dossier-content">
              <div className="dossier-title-row"><span className="dossier-category">{item.category}</span><span className="dossier-case mono">#{item.caseId.replace("CASE-", "CASE-")}</span></div>
              <h3>{item.title}</h3>
              <p className="dossier-description">{item.description}</p>
              <div className="dossier-meta"><span><MapPin size={13} />{item.location}</span><span className="mono">{new Date(item.occurredAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span></div>
              <div className="confidence-line"><span><Sparkles size={12} /> {confidence ? "AI match confidence" : "Waiting for a match"}</span><strong>{confidence ? `${confidence}%` : "—"}</strong></div>
              <div className="confidence-track"><span style={{ width: `${confidence}%` }} /></div>
            </div>
          </motion.article>;
        })}
      </motion.div> : <div className="empty-feed glass-panel"><Search size={19} /><strong>No evidence found</strong><span>Try a different search or filter.</span></div>}
      <div className="feed-end"><span className="feed-end-line" /><span>YOU’RE ALL CAUGHT UP</span><span className="feed-end-line" /></div>
    </section>
  );
}
