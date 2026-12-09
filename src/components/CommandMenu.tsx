"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { ArrowRight, FilePlus2, LayoutDashboard, LoaderCircle, Search, Shield, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { Dossier } from "@/lib/types";

const openCommandMenu = () => window.dispatchEvent(new Event("lf-open-command"));

export function CommandMenuTrigger() {
  return (
    <button className="icon-button header-search-button" aria-label="Search cases (Ctrl+K)" title="Search cases · Ctrl K" onClick={openCommandMenu}>
      <Search size={16} />
    </button>
  );
}

export default function CommandMenu() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [cases, setCases] = useState<Dossier[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  const loadCases = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/items", { cache: "no-store" });
      const data = await response.json() as { items?: Dossier[]; error?: string };
      if (!response.ok || !data.items) throw new Error(data.error || "Could not load cases.");
      setCases(data.items);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load cases.");
    } finally {
      setLoading(false);
      setHasLoaded(true);
    }
  }, []);

  const showMenu = useCallback(() => {
    setOpen(true);
    if (!hasLoaded && !loading) void loadCases();
  }, [hasLoaded, loadCases, loading]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (open) setOpen(false);
        else showMenu();
      }
      if (event.key === "Escape") setOpen(false);
    }
    function onOpen() { showMenu(); }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("lf-open-command", onOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("lf-open-command", onOpen);
    };
  }, [open, showMenu]);

  function navigate(path: string) {
    setOpen(false);
    router.push(path);
  }

  return (
    <Command.Dialog
      open={open}
      onOpenChange={setOpen}
      label="Search cases and navigate"
      overlayClassName="command-overlay"
      className="command-dialog"
      loop
    >
      <div className="command-search-row">
        <Search size={17} />
        <Command.Input placeholder="Search title, category, or case ID..." autoFocus />
        <kbd>ESC</kbd>
      </div>
      <Command.List className="command-list">
        <Command.Empty className="command-empty">{loading ? <><LoaderCircle className="spinner" size={16} /> Searching the evidence room…</> : "No matching cases found."}</Command.Empty>
        <Command.Group heading="QUICK NAVIGATION" className="command-group">
          <Command.Item onSelect={() => navigate("/")} className="command-item">
            <span className="command-item-icon"><Search size={15} /></span><span><strong>Evidence room</strong><small>Browse the live community feed</small></span><ArrowRight size={14} />
          </Command.Item>
          <Command.Item onSelect={() => navigate("/report")} className="command-item">
            <span className="command-item-icon"><FilePlus2 size={15} /></span><span><strong>Open a case</strong><small>Report a lost or found item</small></span><ArrowRight size={14} />
          </Command.Item>
          <Command.Item onSelect={() => navigate("/dashboard")} className="command-item">
            <span className="command-item-icon"><LayoutDashboard size={15} /></span><span><strong>Case workspace</strong><small>Investigate potential matches</small></span><ArrowRight size={14} />
          </Command.Item>
        </Command.Group>
        {cases.length > 0 && <Command.Group heading="OPEN CASES" className="command-group">
          {cases.map((item) => (
            <Command.Item key={item.id} value={`${item.title} ${item.category} ${item.caseId} ${item.location}`} onSelect={() => navigate(`/dashboard?case=${encodeURIComponent(item.caseId)}`)} className="command-item">
              <span className={`command-item-icon case-type-icon ${item.status}`}><Sparkles size={14} /></span>
              <span><strong>{item.title}</strong><small>{item.category} · {item.location}</small></span>
              <kbd>#{item.caseId}</kbd>
            </Command.Item>
          ))}
        </Command.Group>}
      </Command.List>
      <div className="command-footer"><span><Shield size={12} /> Public case details only</span><span><kbd>↑</kbd><kbd>↓</kbd> navigate <kbd>↵</kbd> select</span></div>
    </Command.Dialog>
  );
}
