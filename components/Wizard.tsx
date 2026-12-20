"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import AssetCard from "./AssetCard";
import {
  cityOptions,
  sfAdditional,
  sfAlternative,
  sfFeatured,
  sfSpecsFor,
} from "../lib/data";
import { SfItem } from "../lib/types";
import {
  updateEAcquisitionSession,
  getEAcquisitionDistance,
  getEAcquisitionAssets,
  submitLead,
  EAcquisitionMatch,
  PlaneTypeEnum,
  UrgencyEnum,
} from "../lib/api/eAcquisition";
import { ApiError } from "../lib/api/client";
import {
  getEffectiveRangeNm,
  groupFleetByImageAndRange,
  mapMatchToSfItem,
  ShowroomSfItem,
} from "../lib/wizardHelpers";

const planeCategories = [
  "All Fleet",
  "DIVIDER",
  "Light Jets",
  "Mid-Size",
  "Heavy Jets",
  "Helicopter",
  "Long Range",
  "VIP Airliner",
  "Turboprop",
];

const planeCategoryToEnum: Record<string, PlaneTypeEnum> = {
  "Light Jets": "light_jet",
  "Mid-Size": "mid_size_jet",
  "Heavy Jets": "heavy_jet",
  Helicopter: "helicopter",
  "Long Range": "long_range_jet",
  "VIP Airliner": "vip_airline",
  Turboprop: "turboprop",
};

const planeCategoryToLocalCat: Record<string, string> = {
  "Light Jets": "Light Jet",
  "Mid-Size": "Mid-Size Jet",
  "Heavy Jets": "Heavy Jet",
  Helicopter: "Helicopter",
  "Long Range": "Long Range Jet",
  "VIP Airliner": "VIP Airliner",
  Turboprop: "Turboprop",
};

function parsePriceMillions(price?: string): number {
  if (!price) return 0;
  const match = price.match(/[\d.]+/);
  return match ? parseFloat(match[0]) : 0;
}
function monthsToUrgencyEnum(months: number): UrgencyEnum {
  if (months <= 1) return "month_1";
  if (months <= 3) return "months_3";
  if (months <= 6) return "months_6";
  return "months_12";
}

const wizTitles = ["Plane Type", "Budget", "Range", "Usage"];

const SF_COMPARE_MAX = 4;
const SF_COMPARE_MIN = 2;

function paintPct(value: number, min: number, max: number) {
  return ((value - min) / (max - min)) * 100;
}

interface WizardProps {
  onBack: () => void;
  onOpenAsset: (item: SfItem) => void;
  onOpenCompare: (items: SfItem[]) => void;
}

export default function Wizard({
  onBack,
  onOpenAsset,
  onOpenCompare,
}: WizardProps) {
  const [wstep, setWstep] = useState(0);
  const [selectedPlane, setSelectedPlane] = useState("All Fleet");
  const [budget, setBudget] = useState(80);
  const [usage, setUsage] = useState(200);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [distanceNm, setDistanceNm] = useState<number | null>(null);
  const [distanceLoading, setDistanceLoading] = useState(false);
  const [distanceError, setDistanceError] = useState<string | null>(null);

  const [pax, setPax] = useState(6);
  const [year, setYear] = useState(15);
  const [urgency, setUrgency] = useState(9);
  const [gridPage, setGridPage] = useState(0);

  const [sfSelected, setSfSelected] = useState<SfItem[]>([]);

  //  Backend integration state
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [matches, setMatches] = useState<EAcquisitionMatch[] | null>(null);
  const [totalMatches, setTotalMatches] = useState<number | null>(null);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [requiresAuth, setRequiresAuth] = useState(false);

  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const origin = from.trim();
    const destination = to.trim();
    if (!origin || !destination) {
      setDistanceNm(null);
      setDistanceLoading(false);
      setDistanceError(null);
      return;
    }

    let cancelled = false;
    setDistanceNm(null);
    setDistanceError(null);
    setDistanceLoading(true);

    const timeout = setTimeout(() => {
      void getEAcquisitionDistance(origin, destination)
        .then((result) => {
          if (!cancelled) setDistanceNm(result.distance_nm);
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          setDistanceNm(null);
          setDistanceError(
            error instanceof Error
              ? error.message
              : "Could not calculate the distance for those cities.",
          );
        })
        .finally(() => {
          if (!cancelled) setDistanceLoading(false);
        });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [from, to]);

  const stopAutoAdvance = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const startAutoAdvance = () => {
    stopAutoAdvance();

    timerRef.current = setInterval(() => {
      setWstep((previous) => {
        if (previous >= 3) {
          stopAutoAdvance();
          return previous;
        }

        return previous + 1;
      });
    }, 5000);
  };

  useEffect(() => {
    return () => {
      stopAutoAdvance();
    };
   
  }, []);

  //  Sync filters to the manufacturer Asset catalog + persist session progress
  useEffect(() => {
    setGridPage(0);
    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(async () => {
      setSessionError(null);
      setMatchesLoading(true);
      const planeEnum = planeCategoryToEnum[selectedPlane] ?? null;

      try {
        const assetRes = await getEAcquisitionAssets({
          plane_type: planeEnum,
          budget_max: budget < 100 ? budget * 1_000_000 : null,
          passengers: pax,
          max_age_years: year < 50 ? year : null,
          range_min_nm: distanceNm !== null ? Math.round(distanceNm) : null,
          usage_hours_per_year: usage,
          limit: 200,
        });
        setMatches(assetRes.results);
        setTotalMatches(assetRes.total);
      } catch (err) {
        console.error(err);
        setMatches(null);
        setTotalMatches(null);
      } finally {
        setMatchesLoading(false);
      }

      // Persist session answers in the background (optional for guests)
      try {
        const res = await updateEAcquisitionSession({
          session_token: sessionToken,
          answers: {
            plane_type: planeEnum,
            budget: budget * 1_000_000,
            usage_hours_per_year: usage,
            range_from: from.trim(),
            range_to: to.trim(),
            ...(distanceNm !== null ? { range_nm: distanceNm } : {}),
            passengers: pax,
            model_year_min: new Date().getFullYear() - year,
            urgency_weeks: urgency * 4,
          },
        });
        const token = res.session_token ?? res.id;
        if (token) setSessionToken(token);
        setRequiresAuth(false);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          setRequiresAuth(true);
        }
      }
    }, 350);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [selectedPlane, budget, usage, from, to, distanceNm, pax, year, urgency]);

  const goPrev = () => {
    if (wstep > 0) {
      setWstep(wstep - 1);
    }
  };

  const goNext = () => {
    if (wstep < 3) {
      setWstep(wstep + 1);
    }
  };

  const toggleCompare = (item: SfItem) => {
    setSfSelected((previous) => {
      const exists = previous.some(
        (selectedItem) => selectedItem.name === item.name,
      );

      if (exists) {
        return previous.filter(
          (selectedItem) => selectedItem.name !== item.name,
        );
      }

      const next = [...previous, item];

      if (next.length > SF_COMPARE_MAX) {
        return next.slice(1);
      }

      return next;
    });
  };

  const isSelected = (name: string) =>
    sfSelected.some((item) => item.name === name);
  const handleAssetOpen = (item: SfItem) => {
    onOpenAsset(item);
  };
  const getShowroomCardProps = (item: ShowroomSfItem) => {
    const specs = sfSpecsFor(item);
    const rangeVal = getEffectiveRangeNm(item);
    const paxVal = item.passengerCapacity && item.passengerCapacity > 0 ? item.passengerCapacity : specs.passengers;
    return {
      displayName: item.year ? `${item.year} ${item.name}` : item.name,
      meta: `${rangeVal.toLocaleString()} NM · ${paxVal} PAX`,
      specs,
    };
  };

  const hasRoute = Boolean(from.trim() && to.trim());
  const rangeHint = !hasRoute
    ? "Select cities"
    : distanceLoading
      ? "Calculating..."
      : distanceNm !== null
        ? `≈ ${Math.round(distanceNm).toLocaleString()} NM`
        : distanceError
          ? "Distance unavailable"
          : "Select valid cities";

  const liveMatches = matches?.map(mapMatchToSfItem) ?? null;
  const usingLiveCatalog = liveMatches !== null;

  const combinedFleet: ShowroomSfItem[] = [
    ...sfFeatured.map((item) => ({ ...item, isCatalogAsset: true })),
    ...sfAlternative.map((item) => ({ ...item, isCatalogAsset: true })),
    ...sfAdditional.map((item) => ({ ...item, isCatalogAsset: true })),
  ];

  const currentYear = new Date().getFullYear();
  const targetCat = planeCategoryToLocalCat[selectedPlane];

  const categoryPool = targetCat
    ? combinedFleet.filter((item) => item.cat === targetCat)
    : combinedFleet;

  const filteredLocalFleet = categoryPool.filter((item) => {
    const specs = sfSpecsFor(item);
    const priceM = parsePriceMillions(item.price || specs.price);
    const age = item.year ? currentYear - item.year : 0;

    const matchesBudget = budget >= 100 || priceM === 0 || priceM <= budget;
    const matchesPax = specs.passengers >= pax;
    const matchesYear = year >= 50 || (year === 0 ? age <= 1 : age <= year);

    return matchesBudget && matchesPax && matchesYear;
  });

  const rawFleet: ShowroomSfItem[] = usingLiveCatalog
    ? liveMatches
    : filteredLocalFleet;
  const visibleFleet: ShowroomSfItem[] = groupFleetByImageAndRange(rawFleet);
  const matchedTotal = usingLiveCatalog ? (totalMatches ?? visibleFleet.length) : visibleFleet.length;
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(visibleFleet.length / pageSize));
  const safeGridPage = Math.min(gridPage, totalPages - 1);
  const displayedFleet = visibleFleet.slice(
    safeGridPage * pageSize,
    safeGridPage * pageSize + pageSize,
  );

  async function handleSubmitLead() {
    if (!contactName || !contactEmail || !contactPhone) {
      setLeadError("Please enter your full name, email address, and phone number.");
      return;
    }

    setLeadSubmitting(true);
    setLeadError(null);

    try {
      await submitLead({
        full_name: contactName,
        email: contactEmail,
        phone_number: contactPhone,
        plane_type:
          selectedPlane === "All Fleet"
            ? null
            : planeCategoryToEnum[selectedPlane] ?? "light_jet",
        budget_max: budget * 1_000_000,
        range_from_city: from || "N/A",
        range_to_city: to || "N/A",
        usage_hours_per_year: usage,
        passengers_count: pax,
        model_year_min: new Date().getFullYear() - year,
        acquisition_urgency: monthsToUrgencyEnum(urgency),
      });
      setLeadSubmitted(true);
    } catch (err) {
      console.error(err);
      if (err instanceof ApiError && err.status === 401) {
        setLeadError("Please sign in to submit your acquisition request.");
      } else {
        setLeadError("Lead not submitted. Try again.");
      }
    } finally {
      setLeadSubmitting(false);
    }
  }

  return (
    <div className="wiz-layout">
      <div className="wiz-go-back-row">
        <button type="button" className="wiz-go-back-btn" onClick={onBack}>
          ← Go Back
        </button>
      </div>

      {/* Card 1: Title -> Line statement -> 4 Steps -> Filter buttons */}
      <div className="wiz-hero-banner">
        <div
          className="wiz-top-progress"
          style={{ width: `${((wstep + 1) / 4) * 100}%` }}
        />

        {/* Glowing aircraft cabin schematic blueprint (brushed metallic silver) */}
        <svg
          className="wiz-blueprint-bg"
          viewBox="0 0 820 320"
          fill="none"
          aria-hidden="true"
        >
          <g opacity="0.58" stroke="rgba(210, 224, 242, 0.38)" strokeWidth="1.1">
            <path d="M295 118 L435 12 L485 12 L410 118" />
            <path d="M295 202 L435 308 L485 308 L410 202" />
            <path d="M620 132 L725 48 L758 48 L700 132" />
            <path d="M620 188 L725 272 L758 272 L700 188" />
            <rect x="520" y="92" width="84" height="24" rx="8" />
            <rect x="520" y="204" width="84" height="24" rx="8" />
            <path d="M44 160 C44 128, 118 118, 195 118 L575 118 C640 118, 706 142, 738 160 C706 178, 640 202, 575 202 L195 202 C118 202, 44 192, 44 160 Z" />
            <path d="M88 160 L124 134 L156 134 L144 160 L156 186 L124 186 Z" />
          </g>
          <g stroke="rgba(222, 232, 246, 0.52)" strokeWidth="1.15">
            <line x1="185" y1="126" x2="185" y2="194" />
            <line x1="255" y1="126" x2="255" y2="194" />
            <line x1="395" y1="126" x2="395" y2="194" />
            <line x1="515" y1="126" x2="515" y2="194" />
            <rect x="274" y="132" width="22" height="17" rx="3" />
            <rect x="314" y="132" width="22" height="17" rx="3" />
            <rect x="354" y="132" width="22" height="17" rx="3" />
            <rect x="274" y="171" width="22" height="17" rx="3" />
            <rect x="314" y="171" width="22" height="17" rx="3" />
            <rect x="354" y="171" width="22" height="17" rx="3" />
            <rect x="415" y="133" width="46" height="18" rx="3" />
            <rect x="415" y="169" width="46" height="18" rx="3" />
            <rect x="472" y="138" width="28" height="44" rx="4" />
            <rect x="530" y="134" width="66" height="22" rx="4" />
            <rect x="530" y="164" width="66" height="22" rx="4" />
          </g>
        </svg>

        {/* 1. Title & 2. Line statement */}
        <div className="wizard-header-meta">
          <h1 className="wizard-heading-inline">Match Your Jet</h1>
          <p className="wizard-subtitle">
            Select your mission criteria · Compare recommended aircraft models
          </p>
        </div>

        {/* 3. 4 Steps */}
        <div className="wiz-steps-row">
          <div className="wiz-step-tabs" role="tablist" aria-label="Match Your Jet Steps">
            {wizTitles.map((title, index) => (
              <button
                key={title}
                type="button"
                role="tab"
                aria-selected={index === wstep}
                className={`wiz-step-tab ${index === wstep ? "active" : ""}`}
                onClick={() => setWstep(index)}
              >
                <span className="wiz-step-num">0{index + 1}</span>
                <span>{title}</span>
              </button>
            ))}
          </div>

          <div className="wiz-arrows">
            <button
              type="button"
              aria-label="Previous step"
              className={
                wstep === 0 ? "wiz-arrow-btn prev disabled" : "wiz-arrow-btn prev"
              }
              onClick={goPrev}
            >
              ‹
            </button>

            <button
              type="button"
              aria-label="Next step"
              disabled={wstep >= 3}
              className={
                wstep >= 3 ? "wiz-arrow-btn next disabled" : "wiz-arrow-btn next"
              }
              onClick={goNext}
            >
              ›
            </button>
          </div>
        </div>

        {/* 4. Filter buttons / active step controls */}
        <div className="wiz-controls-stage">
          <AnimatePresence mode="wait">
            <motion.div
              key={wstep}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {wstep === 0 && (
                <div>
                  <div className="plane-buttons-light">
                    {planeCategories.map((category, index) =>
                      category === "DIVIDER" ? (
                        <div className="plane-divider-light" key={`divider-${index}`} />
                      ) : (
                        <button
                          type="button"
                          key={category}
                          className={
                            selectedPlane === category
                              ? "plane-chip-light selected"
                              : "plane-chip-light"
                          }
                          onClick={() => setSelectedPlane(category)}
                        >
                          <span>{category}</span>
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}

              {wstep === 1 && (
                <div>
                  <div className="wiz-slider-row-light">
                    <span className="wiz-slider-label-light">
                      Maximum Budget
                    </span>

                    <div className="wiz-amount-box-light">
                      <span className="prefix">$</span>
                      <input
                        type="number"
                        value={budget}
                        onChange={(event) =>
                          setBudget(Number(event.target.value) || 0)
                        }
                      />
                      <span className="suffix">M</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    className="wiz-range-light"
                    min={1}
                    max={100}
                    value={budget}
                    onChange={(event) => setBudget(Number(event.target.value))}
                    style={{
                      background: `linear-gradient(90deg, var(--wiz-slider-fill) ${paintPct(budget, 1, 100)}%, var(--line-2) ${paintPct(budget, 1, 100)}%)`,
                    }}
                  />

                  <div className="wiz-ticks-light">
                    <span>$1M</span>
                    <span>$15M</span>
                    <span>$35M</span>
                    <span>$50M</span>
                    <span>$100M+</span>
                  </div>
                </div>
              )}

              {wstep === 2 && (
                <div>
                  <div className="wiz-range-fields-light">
                    <input
                      type="text"
                      placeholder="Departure city..."
                      list="cityOptions"
                      autoComplete="off"
                      value={from}
                      onChange={(event) => {
                        setFrom(event.target.value);
                        setDistanceNm(null);
                        setDistanceError(null);
                      }}
                    />

                    <span className="wiz-range-arrow">→</span>

                    <input
                      type="text"
                      placeholder="Destination city..."
                      list="cityOptions"
                      autoComplete="off"
                      value={to}
                      onChange={(event) => {
                        setTo(event.target.value);
                        setDistanceNm(null);
                        setDistanceError(null);
                      }}
                    />

                    <span className="wiz-range-hint">{rangeHint}</span>
                  </div>
                  {distanceError && (
                    <p
                      className="mt-1 text-xs"
                      role="status"
                      style={{ color: "var(--text-muted, #9ca3af)" }}
                    >
                      {distanceError}
                    </p>
                  )}

                  <datalist id="cityOptions">
                    {cityOptions.map((city) => (
                      <option value={city} key={city} />
                    ))}
                  </datalist>
                </div>
              )}

              {wstep === 3 && (
                <div>
                  <div className="wiz-slider-row-light">
                    <span className="wiz-slider-label-light">
                      Flight Hours / Year
                    </span>

                    <div className="wiz-amount-box-light">
                      <input
                        type="number"
                        value={usage}
                        onChange={(event) =>
                          setUsage(Number(event.target.value) || 0)
                        }
                      />
                      <span className="suffix">hrs</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    className="wiz-range-light"
                    min={0}
                    max={1500}
                    value={usage}
                    onChange={(event) => setUsage(Number(event.target.value))}
                    style={{
                      background: `linear-gradient(90deg, var(--wiz-slider-fill) ${paintPct(usage, 0, 1500)}%, var(--line-2) ${paintPct(usage, 0, 1500)}%)`,
                    }}
                  />

                  <div className="wiz-ticks-light">
                    <span>50 hrs</span>
                    <span>750 hrs</span>
                    <span>1,500 hrs</span>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {sessionError && !requiresAuth && (
            <div className="wiz-status-banner" style={{ color: "var(--danger)" }}>
              <span>{sessionError}</span>
            </div>
          )}
        </div>
      </div>

      {/* Middle Row: Left Filters + Request Bespoke Sourcing Column + Jet Showcase Grid */}
      <div className="assets-body wiz-assets-preview">
        <div className="wiz-left-column">
          <div className="assets-sidebar">
          <div className="side-filter">
            <div className="side-filter-label">
              Passengers
              <span className="side-filter-value">
                {pax === 100 ? "100+" : `${pax}+`}
              </span>
            </div>

            <input
              type="range"
              className="wiz-range-light"
              min={2}
              max={100}
              value={pax}
              onChange={(event) => setPax(Number(event.target.value))}
              style={{
                background: `linear-gradient(90deg, var(--wiz-slider-fill) ${paintPct(pax, 2, 100)}%, var(--line-2) ${paintPct(pax, 2, 100)}%)`,
              }}
            />

            <div className="side-filter-labels">
              <span>2</span>
              <span>100+</span>
            </div>
          </div>

          <div className="side-filter">
            <div className="side-filter-label">
              Model Year
              <span className="side-filter-value">
                {year === 0 ? "New" : `≤${year}yr`}
              </span>
            </div>

            <input
              type="range"
              className="wiz-range-light"
              min={0}
              max={50}
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
              style={{
                background: `linear-gradient(90deg, var(--wiz-slider-fill) ${paintPct(year, 0, 50)}%, var(--line-2) ${paintPct(year, 0, 50)}%)`,
              }}
            />

            <div className="side-filter-labels">
              <span>New</span>
              <span>≤50yr</span>
            </div>
          </div>

          <div className="side-filter">
            <div className="side-filter-label">
              Urgency
              <span className="side-filter-value">
                {urgency} mo
              </span>
            </div>

            <input
              type="range"
              className="wiz-range-light"
              min={1}
              max={12}
              value={urgency}
              onChange={(event) => setUrgency(Number(event.target.value))}
              style={{
                background: `linear-gradient(90deg, var(--wiz-slider-fill) ${paintPct(urgency, 1, 12)}%, var(--line-2) ${paintPct(urgency, 1, 12)}%)`,
              }}
            />

            <div className="side-filter-labels">
              <span>1 mo</span>
              <span>12 mo</span>
            </div>
          </div>

          <div className="wiz-compare-tray">
            <button
              type="button"
              className="btn-sharp btn-dark-active"
              disabled={sfSelected.length < SF_COMPARE_MIN}
              style={{
                opacity: sfSelected.length < SF_COMPARE_MIN ? 0.45 : 1,
                cursor:
                  sfSelected.length < SF_COMPARE_MIN ? "not-allowed" : "pointer",
              }}
              onClick={() => onOpenCompare(sfSelected)}
            >
              Compare
              {sfSelected.length ? ` (${sfSelected.length}/${SF_COMPARE_MAX})` : ""}
            </button>
          </div>
          </div>

          {/* Card 3: Request Bespoke Sourcing docked directly beneath filters */}
          {!leadSubmitted ? (
            <div className="wiz-lead-card">
              <div className="wiz-lead-head">
                <h4>Request Bespoke Sourcing</h4>
              </div>

              <div className="wiz-lead-grid">
                <input
                  type="text"
                  className="wiz-lead-input"
                  placeholder="Full name"
                  value={contactName}
                  onChange={(event) => setContactName(event.target.value)}
                />
                <input
                  type="email"
                  className="wiz-lead-input"
                  placeholder="Email address"
                  value={contactEmail}
                  onChange={(event) => setContactEmail(event.target.value)}
                />
                <input
                  type="tel"
                  className="wiz-lead-input"
                  placeholder="Phone number"
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                />
                <button
                  type="button"
                  className="btn-sharp btn-dark-active"
                  disabled={leadSubmitting}
                  onClick={handleSubmitLead}
                >
                  {leadSubmitting ? "Submitting..." : "Get Matched →"}
                </button>
              </div>

              {leadError && (
                <div style={{ color: "var(--danger)", fontSize: 12 }}>{leadError}</div>
              )}
            </div>
          ) : (
            <div
              className="wiz-status-banner"
              style={{ color: "var(--success)", borderColor: "rgba(61, 213, 152, 0.35)" }}
            >
              <span>Request received — an M1 acquisition advisor will contact you shortly.</span>
            </div>
          )}
        </div>

        <div className="wiz-assets-lists">
          <div className="wiz-showcase-section">
            <div className="wiz-showcase-section-head">
              <h3>
                {matchedTotal} Matching Aircraft {matchedTotal === 1 ? "Model" : "Models"}
              </h3>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                {matchesLoading && (
                  <span className="wiz-updating-label">Filtering…</span>
                )}
                {totalPages > 1 && (
                  <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <button
                      type="button"
                      aria-label="Previous aircraft page"
                      className="wiz-arrow-btn"
                      disabled={safeGridPage === 0}
                      onClick={() => setGridPage((p) => Math.max(0, p - 1))}
                      style={{ opacity: safeGridPage === 0 ? 0.35 : 1 }}
                    >
                      ‹
                    </button>
                    <span className="wiz-updating-label">
                      {safeGridPage + 1} / {totalPages}
                    </span>
                    <button
                      type="button"
                      aria-label="Next aircraft page"
                      className="wiz-arrow-btn"
                      disabled={safeGridPage >= totalPages - 1}
                      onClick={() => setGridPage((p) => Math.min(totalPages - 1, p + 1))}
                      style={{ opacity: safeGridPage >= totalPages - 1 ? 0.35 : 1 }}
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            </div>

            {displayedFleet.length === 0 ? (
              <div
                style={{
                  padding: "48px 16px",
                  textAlign: "center",
                  color: "var(--text-dim)",
                  fontSize: 13,
                }}
              >
                No aircraft models match these filters.
              </div>
            ) : (
              <div className="wiz-showcase-grid">
                {displayedFleet.map((item) => {
                  const info = getShowroomCardProps(item);
                  return (
                    <AssetCard
                      key={item.id || item.name}
                      name={info.displayName}
                      cat={item.cat}
                      year={item.year}
                      image={item.image}
                      small
                      minimal
                      showMetaInMinimal
                      metaOverride={info.meta}
                      selected={isSelected(item.name)}
                      onToggleCompare={() => toggleCompare(item)}
                      onClick={() => handleAssetOpen(item)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}