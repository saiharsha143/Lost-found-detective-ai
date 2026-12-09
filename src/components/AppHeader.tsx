"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Command, Menu, Moon, Shield, Sun } from "lucide-react";
import { CommandMenuTrigger } from "./CommandMenu";

export default function AppHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("lf-theme");
    document.documentElement.dataset.theme = savedTheme === "light" ? "light" : "dark";
  }, []);

  function toggleTheme() {
    const next = document.documentElement.dataset.theme !== "light";
    document.documentElement.dataset.theme = next ? "light" : "dark";
    localStorage.setItem("lf-theme", next ? "light" : "dark");
  }

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand" aria-label="Lost and Found Detective home">
          <span className="brand-mark"><Command size={17} strokeWidth={2.2} /></span>
          <span>lost<span className="brand-amp">&</span>found<span className="brand-light">detective</span></span>
        </Link>
        <button className="mobile-menu icon-button" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}><Menu size={19} /></button>
        <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`}>
          <Link href="/#evidence" onClick={() => setMenuOpen(false)}>Evidence feed</Link>
          <Link href="/dashboard" onClick={() => setMenuOpen(false)}>Case dashboard</Link>
          <Link href="/report" onClick={() => setMenuOpen(false)}>How it works</Link>
        </nav>
        <div className="header-actions">
          <CommandMenuTrigger />
          <button className="icon-button theme-toggle" aria-label="Toggle light and dark mode" onClick={toggleTheme}><Sun className="sun-icon" size={16} /><Moon className="moon-icon" size={16} /></button>
          <Link className="button button-small button-outline header-report" href="/report">Open a case <ArrowUpRight size={14} /></Link>
          <span className="secure-label"><Shield size={12} /> PRIVATE BY DESIGN</span>
        </div>
      </div>
    </header>
  );
}
