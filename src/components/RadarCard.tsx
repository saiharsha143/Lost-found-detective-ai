"use client";

import { motion } from "framer-motion";
import { Activity, ArrowUpRight, Crosshair, Radio, ScanLine } from "lucide-react";
import type { Dossier } from "@/lib/types";

const alerts = [
  { title: "Canvas daypack", detail: "2 blocks · Green Library", score: "94", status: "POTENTIAL MATCH" },
  { title: "Sony headphones", detail: "Engineering Quad · 0.3 km", score: "88", status: "HIGH SIGNAL" },
  { title: "Travel mug", detail: "Student Union · 0.6 km", score: "71", status: "SCANNING" },
];

export default function RadarCard({ items }: { items: Dossier[] }) {
  return (
    <motion.aside className="radar-card glass-panel" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.15 }}>
      <div className="radar-header">
        <div><span className="eyebrow"><span className="live-dot" /> LIVE DETECTIVE NETWORK</span><h2>Precision radar</h2></div>
        <button className="radar-control" aria-label="Radar is actively scanning"><Radio size={16} /></button>
      </div>
      <div className="radar-field">
        <div className="radar-circle radar-circle-outer" /><div className="radar-circle radar-circle-mid" /><div className="radar-circle radar-circle-inner" />
        <div className="radar-cross horizontal" /><div className="radar-cross vertical" />
        <div className="radar-sweep" />
        <div className="radar-center"><Crosshair size={19} /></div>
        {items.slice(0, 5).map((item, index) => {
          const x = Math.max(15, Math.min(85, 50 + (item.longitude + 122.1697) * 4_000));
          const y = Math.max(14, Math.min(84, 50 - (item.latitude - 37.4275) * 4_000));
          return <motion.span
            key={item.id}
            className={`radar-blip ${item.status}`}
            style={{ left: `${x}%`, top: `${y}%` }}
            title={`${item.status.toUpperCase()} · ${item.title}`}
            animate={{ opacity: [0.35, 1, 0.35], scale: [0.85, 1.3, 0.85] }}
            transition={{ repeat: Infinity, duration: 2.1 + (index % 3) * 0.35, delay: index * 0.18 }}
          />;
        })}
        <span className="radar-axis axis-top">N 37.4275°</span><span className="radar-axis axis-right">W 122.1697°</span>
        <span className="radar-scan-tag"><ScanLine size={12} /> AUTO-SCAN ACTIVE</span>
      </div>
      <div className="radar-footer">
        <div><span className="radar-stat">08</span><span>open cases</span></div>
        <div><span className="radar-stat cyan-text">03</span><span>signals found</span></div>
        <div><span className="radar-stat amber-text">94%</span><span>top confidence</span></div>
      </div>
      <div className="radar-alerts-head"><span>RECENT SIGNALS</span><span className="mono">UPDATED JUST NOW</span></div>
      <div className="radar-alerts">
        {alerts.map((alert, index) => (
          <motion.div key={alert.title} className="radar-alert" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.48 + index * 0.12 }}>
            <span className={`alert-indicator alert-${index}`}><Activity size={13} /></span>
            <div className="alert-copy"><strong>{alert.title}</strong><span>{alert.detail}</span></div>
            <div className="alert-score"><strong>{alert.score}%</strong><span>{alert.status}</span></div>
          </motion.div>
        ))}
      </div>
      <a className="radar-link" href="/dashboard">Open investigation workspace <ArrowUpRight size={14} /></a>
    </motion.aside>
  );
}
