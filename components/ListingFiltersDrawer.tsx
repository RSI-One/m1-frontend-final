"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSite, BUDGET_MIN, BUDGET_MAX } from "../lib/site-context";
import FilterRotaryMeter from "./FilterRotaryMeter";

export default function ListingFiltersDrawer({
  zIndex = 9999,
}: {
  zIndex?: number;
}) {
  const {
    filterDrawerOpen,
    setFilterDrawerOpen,
    maxBudget,
    setMaxBudget,
    jetType,
    setJetType,
    minPassengers,
    setMinPassengers,
    minRange,
    setMinRange,
    setSearch,
    showToast,
  } = useSite();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close on Escape key
  useEffect(() => {
    if (!filterDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setFilterDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [filterDrawerOpen, setFilterDrawerOpen]);

  if (!mounted || !filterDrawerOpen) return null;

  const clearFilters = () => {
    setMaxBudget(BUDGET_MAX);
    setSearch("");
    setJetType("");
    setMinPassengers(0);
    setMinRange(0);
    showToast("Filters reset");
  };

  const drawerContent = (
    <>
      {/* ── Overlay Backdrop ── */}
      <div
        className="overlay"
        onClick={() => setFilterDrawerOpen(false)}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: zIndex - 1,
          backgroundColor: "rgba(0, 0, 0, 0.65)",
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
        }}
      />

      {/* ── Filter Drawer (Left Side) ── */}
      <div
        className="drawer left show"
        style={{
          zIndex,
          position: "fixed",
          top: "76px",
          left: "28px",
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Listing Filters"
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <h3 style={{ margin: 0 }}>Listing Filters</h3>
          <button
            type="button"
            onClick={() => setFilterDrawerOpen(false)}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--muted)",
              fontSize: 16,
              cursor: "pointer",
              padding: "2px 6px",
            }}
            aria-label="Close filters"
          >
            ✕
          </button>
        </div>
        <p>Refine displayed fleet assets.</p>

        {/* Subtle Round Meters for Pricing & Range */}
        <div className="drawer-meters-grid">
          <div className="drawer-meter-card">
            <div className="drawer-meter-card-head">
              <span>Max Budget</span>
              <span className="drawer-meter-card-val">${maxBudget}M</span>
            </div>
            <FilterRotaryMeter
              label="PRICE CAP"
              value={maxBudget}
              min={BUDGET_MIN}
              max={BUDGET_MAX}
              displayValue={`$${maxBudget}M`}
              minLabel={`$${BUDGET_MIN}M`}
              maxLabel={`$${BUDGET_MAX}M`}
              onChange={setMaxBudget}
            />
          </div>

          <div className="drawer-meter-card">
            <div className="drawer-meter-card-head">
              <span>Min Range</span>
              <span className="drawer-meter-card-val">
                {minRange === 0 ? "Any" : `${minRange.toLocaleString()} NM`}
              </span>
            </div>
            <FilterRotaryMeter
              label="RANGE"
              value={Math.round(minRange / 100)}
              min={0}
              max={70}
              displayValue={minRange === 0 ? "Any" : `${minRange}`}
              minLabel="0"
              maxLabel="7,000"
              onChange={(step) => setMinRange(step * 100)}
            />
          </div>
        </div>

        {/* Jet Type */}
        <div
          className="mini"
          style={{
            borderTop: "none",
            paddingTop: 14,
            flexDirection: "column",
            gap: 8,
          }}
        >
          <label style={{ fontSize: 12, opacity: 0.8 }}>Jet Type</label>
          <select
            value={jetType}
            onChange={(e) => setJetType(e.target.value)}
            style={{ width: "100%", padding: "7px 10px" }}
          >
            <option value="">Any</option>
            <option value="LIGHT_JET">Light Jet</option>
            <option value="MID_SIZE_JET">Mid-Size Jet</option>
            <option value="SUPER_MID_JET">Super Mid Jet</option>
            <option value="HEAVY_JET">Heavy Jet</option>
            <option value="ULTRA_LONG_RANGE">Ultra Long Range</option>
            <option value="TURBOPROP">Turboprop</option>
            <option value="HELICOPTER">Helicopter</option>
            <option value="MARITIME_VESSEL">Maritime Vessel</option>
          </select>
        </div>

        {/* Min Passengers (simple dropdown) */}
        <div
          className="mini"
          style={{
            borderTop: "none",
            paddingTop: 6,
            flexDirection: "column",
            gap: 8,
          }}
        >
          <label style={{ fontSize: 12, opacity: 0.8 }}>Min Passengers</label>
          <select
            aria-label="Minimum passengers"
            value={minPassengers}
            onChange={(e) => setMinPassengers(Number(e.target.value))}
            style={{ width: "100%", padding: "7px 10px" }}
          >
            <option value={0}>Any</option>
            <option value={4}>4+ passengers</option>
            <option value={6}>6+ passengers</option>
            <option value={8}>8+ passengers</option>
            <option value={10}>10+ passengers</option>
            <option value={12}>12+ passengers</option>
            <option value={16}>16+ passengers</option>
            <option value={19}>19+ passengers</option>
          </select>
        </div>

        {/* Buttons */}
        <div className="btn-row" style={{ marginTop: 28 }}>
          <button className="btn-sharp" onClick={clearFilters}>
            Reset
          </button>
          <button
            className="btn-sharp btn-accent"
            onClick={() => {
              setFilterDrawerOpen(false);
              showToast("Filters applied.");
            }}
          >
            Apply
          </button>
        </div>
      </div>
    </>
  );

  return createPortal(drawerContent, document.body);
}

