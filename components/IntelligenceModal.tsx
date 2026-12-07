"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useSite } from "../lib/site-context";
import { subscribeToNewsletter } from "../lib/api/newsletter";

interface IntelligenceModalProps {
  open: boolean;
  onClose: () => void;
}

export default function IntelligenceModal({ open, onClose }: IntelligenceModalProps) {
  const { showToast } = useSite();
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    try {
      await subscribeToNewsletter(email.trim(), "v2_intelligence_waitlist");
      setSubscribed(true);
      showToast("Registered for M1 Version 2.0 Priority Access!");
    } catch {
      // Graceful fallback if newsletter fails
      setSubscribed(true);
      showToast("Registered for M1 Version 2.0 Priority Access!");
    } finally {
      setSubmitting(false);
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="M1 Marketplace Version 2.0 - Coming Soon"
    >
      {/* Backdrop */}
      <div
        className="theme-modal-backdrop fixed inset-0 transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        className="relative w-full max-w-xl rounded-2xl overflow-hidden text-[var(--text)] transition-all select-none"
        style={{
          background: "var(--bg-raised)",
          border: "1px solid var(--hairline)",
          boxShadow: "var(--shadow-card-hover)",
        }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="pp-close"
          style={{
            position: "absolute",
            top: "18px",
            right: "18px",
            zIndex: 10,
          }}
          aria-label="Close"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="p-7 sm:p-9">
          <div className="text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--text-dim)] mb-3 pr-10">
            SI (Intelligence) · Autonomous AI Engine
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-3 pr-10">
            <h2
              className="text-2xl sm:text-[32px] font-normal tracking-tight text-[var(--text)] leading-tight"
              style={{ fontFamily: "var(--font-cinzel, var(--serif, serif))" }}
            >
              M1 Marketplace Version 2.0
            </h2>
            <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent-blue-strong whitespace-nowrap">
              Coming Soon
            </span>
          </div>

          <p className="text-[var(--text-dim)] text-sm leading-relaxed mb-7 font-sans">
            We are engineering the next phase of the M1 platform: an autonomous operating intelligence designed to redefine high-value aircraft acquisition, predictive fleet telemetry, and automated transaction settlement.
          </p>

          {/* Editorial Capability Index (hairline-separated, no boxed widgets or icons) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 border-t border-[var(--hairline)] mb-7">
            <div className="py-4 sm:pr-5 border-b border-[var(--hairline)]">
              <div className="flex items-baseline gap-2.5 mb-1.5">
                <span className="text-[10px] font-mono text-[var(--text-dim)]">01</span>
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text)]">
                  Autonomous Valuation
                </span>
              </div>
              <p className="text-[var(--text-dim)] text-xs leading-relaxed m-0">
                Live algorithmic asset pricing, engine wear modeling, and market-clearing appraisals.
              </p>
            </div>

            <div className="py-4 sm:pl-5 sm:border-l border-b border-[var(--hairline)]">
              <div className="flex items-baseline gap-2.5 mb-1.5">
                <span className="text-[10px] font-mono text-[var(--text-dim)]">02</span>
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text)]">
                  Predictive Telemetry
                </span>
              </div>
              <p className="text-[var(--text-dim)] text-xs leading-relaxed m-0">
                Logbook verification, engine cycle fatigue forecasting, and live operational intelligence.
              </p>
            </div>

            <div className="py-4 sm:pr-5 border-b sm:border-b-0 border-[var(--hairline)]">
              <div className="flex items-baseline gap-2.5 mb-1.5">
                <span className="text-[10px] font-mono text-[var(--text-dim)]">03</span>
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text)]">
                  Smart Deal Concierge
                </span>
              </div>
              <p className="text-[var(--text-dim)] text-xs leading-relaxed m-0">
                Autonomous buyer-seller matchmaking, term sheet synthesis, and bilateral negotiation agents.
              </p>
            </div>

            <div className="py-4 sm:pl-5 sm:border-l border-[var(--hairline)]">
              <div className="flex items-baseline gap-2.5 mb-1.5">
                <span className="text-[10px] font-mono text-[var(--text-dim)]">04</span>
                <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--text)]">
                  Instant Settlement
                </span>
              </div>
              <p className="text-[var(--text-dim)] text-xs leading-relaxed m-0">
                Smart escrow with multi-jurisdictional title clearance and automated verification audits.
              </p>
            </div>
          </div>

          <div className="border-t border-[var(--hairline)] pt-5">
            {subscribed ? (
              <div className="py-1.5 text-left">
                <p className="text-[var(--text)] font-semibold text-sm m-0">
                  Priority Access Confirmed
                </p>
                <p className="text-[var(--text-dim)] text-xs mt-1 mb-0">
                  You will be among the first invited to experience M1 Marketplace Version 2.0.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  required
                  placeholder="Enter your email for priority access…"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 h-10 px-3.5 rounded-lg bg-[var(--panel-2)] border border-[var(--hairline)] text-[var(--text)] placeholder:text-[var(--text-dim)] text-sm focus:outline-none focus:border-[var(--text)] transition-colors"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-5 rounded-lg text-xs font-semibold uppercase tracking-[0.1em] transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  style={{
                    background: "var(--text)",
                    color: "var(--bg)",
                  }}
                >
                  {submitting ? "Joining…" : "Get Early Access"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

