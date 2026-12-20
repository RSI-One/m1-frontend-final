"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Jet } from "../lib/types";
import { useSite } from "../lib/site-context";

interface SavedAssetsModalProps {
  open: boolean;
  onClose: () => void;
  onSelectAsset?: (jet: Jet) => void;
}

export default function SavedAssetsModal({
  open,
  onClose,
  onSelectAsset,
}: SavedAssetsModalProps) {
  const [mounted, setMounted] = useState(false);
  const {
    savedListings,
    savedListingsLoading,
    savedListingsError,
    pendingSavedListingIds,
    refreshSavedListings,
    toggleSavedListing,
  } = useSite();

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

  const removeSaved = (jet: Jet) => {
    void toggleSavedListing(jet);
  };

  if (!mounted || !open) return null;

  const content = (
    <div className="fixed inset-0 z-[250] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="theme-modal-backdrop absolute inset-0 transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="theme-modal relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200" role="dialog" aria-modal="true" aria-label="Saved assets portfolio">
        {/* Header */}
        <div className="theme-modal-header flex items-center justify-between px-6 py-5 border-b">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-accent-blue/10 border border-accent-blue/30 flex items-center justify-center text-accent-blue-strong text-sm font-semibold">
              ♥
            </div>
            <div>
              <h3 className="text-base font-semibold tracking-wide text-[var(--text)] uppercase font-sans">
                Saved Assets Portfolio
              </h3>
              <p className="text-xs text-[var(--text-dim)]">
                {savedListings.length} {savedListings.length === 1 ? "aircraft" : "aircraft"} in your bookmarked fleet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="theme-modal-close w-8 h-8 rounded-full flex items-center justify-center transition-all text-sm cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Assets List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {savedListingsLoading ? (
            <div className="py-16 text-center text-sm text-[var(--text-dim)]" role="status">
              Loading saved aircraft...
            </div>
          ) : savedListingsError ? (
            <div className="py-16 text-center text-sm text-red-500" role="alert">
              <p>{savedListingsError}</p>
              <button
                type="button"
                className="theme-modal-button mt-4 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-lg"
                onClick={() => void refreshSavedListings()}
              >
                Try again
              </button>
            </div>
          ) : savedListings.length === 0 ? (
            <div className="py-16 text-center text-[var(--text-dim)] space-y-3">
              <div className="text-3xl text-[var(--silver-dim)]">♡</div>
              <div className="text-sm font-medium text-[var(--text)]">Your Saved Portfolio is Empty</div>
              <p className="text-xs text-[var(--text-dim)] max-w-sm mx-auto">
                Save an aircraft listing to keep it in your account.
              </p>
            </div>
          ) : (
            savedListings.map((jet) => (
              <div
                key={jet.id || jet.name}
                className="theme-modal-card group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl transition-all duration-200"
              >
                <div className="flex items-center gap-4">
                  <div className="relative w-24 h-16 rounded-lg overflow-hidden border border-[var(--hairline)] bg-[var(--panel-2)] shrink-0">
                    <img
                      src={jet.image || "/images/hero.png"}
                      alt={jet.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-widest text-[var(--text-dim)] font-mono">
                      {jet.cat || "Executive Aircraft"}
                    </div>
                    <div className="text-sm font-semibold text-[var(--text)] tracking-wide">
                      {jet.name}
                    </div>
                    <div className="text-xs text-accent-blue-strong font-mono font-medium mt-0.5">
                      {jet.price} · {jet.loc}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectAsset?.(jet);
                    }}
                    className="theme-modal-button px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all shadow-sm cursor-pointer"
                  >
                    Inspect
                  </button>
                  <button
                    type="button"
                    disabled={savedListingsLoading || pendingSavedListingIds.has(jet.id || "")}
                    onClick={() => removeSaved(jet)}
                    className="px-2.5 py-1.5 text-xs text-[var(--text-dim)] hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                    title="Remove from saved"
                  >
                    {jet.id && pendingSavedListingIds.has(jet.id) ? "Removing..." : "Remove"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="theme-modal-footer px-6 py-4 border-t flex items-center justify-between text-xs text-[var(--text-dim)]">
          <span>Saved listings synced to your account</span>
          <button
            type="button"
            onClick={onClose}
            className="text-[var(--text-dim)] hover:text-[var(--accent-blue)] transition-colors"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

