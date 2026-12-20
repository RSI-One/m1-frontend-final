"use client";

import { AnimatePresence, motion } from "framer-motion";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getAssetOverview,
  jets,
  sfAdditional,
  sfAlternative,
  sfFeatured,
  sfSpecsFor,
} from "../lib/data";
import { Jet, SfItem } from "../lib/types";
import { useSite } from "../lib/site-context";
import { ApiError } from "../lib/api/client";
import {
  reportListing,
  requestAircraftSourcing,
  requestListingMeeting,
  startListingAcquisition,
  startListingConversation,
} from "../lib/api/listingActions";

type Asset = Jet | SfItem;

interface AssetModalProps {
  asset: Asset | null;
  onClose: () => void;
  presentation?: "modal" | "page";
  assetMode?: "asset" | "listing";
  switchableListings?: Jet[];
  onSwitchAsset?: (nextAsset: Asset) => void;
  onOpenConversation?: (conversationId: string) => void;
}

type TabKey = "details" | "documents";

function isSfItem(asset: Asset): asset is SfItem {
  return "year" in asset;
}

function isListingJet(asset: Asset | null): asset is Jet {
  return Boolean(
    asset &&
      asset.id &&
      !("isCatalogAsset" in asset && asset.isCatalogAsset) &&
      "price" in asset &&
      typeof asset.price === "string" &&
      "loc" in asset &&
      typeof asset.loc === "string",
  );
}

function getMakeAndModel(fullName: string): { make: string; model: string } {
  const knownMakers = [
    "HondaJet",
    "Adam Aircraft",
    "Gulfstream",
    "Bombardier",
    "Dassault",
    "Cessna",
    "Embraer",
    "Pilatus",
    "Beechcraft",
    "Boeing",
    "Airbus",
    "AgustaWestland",
    "Sikorsky",
    "Azimut",
    "Sunseeker",
    "Benetti",
    "Riva",
    "Feadship",
  ];
  for (const m of knownMakers) {
    if (fullName.toLowerCase().startsWith(m.toLowerCase())) {
      return { make: m, model: fullName };
    }
  }
  const parts = fullName.split(" ");
  return {
    make: parts[0] || "Aircraft",
    model: fullName,
  };
}

interface PhotoItem {
  url: string;
  label: string;
}

interface DocGroup {
  title: string;
  items: { name: string; verified: boolean }[];
}

const defaultDocumentGroups: DocGroup[] = [
  {
    title: "Airworthiness & Registration",
    items: [
      { name: "Certificate of Airworthiness (Standard)", verified: true },
      { name: "FAA / EASA Registration Certificate", verified: true },
      { name: "Radio Station License", verified: true },
    ],
  },
  {
    title: "Maintenance & Inspection Records",
    items: [
      { name: "Airframe Logbooks (Complete from New)", verified: true },
      { name: "Engine 1 & 2 Logbooks (Factory Spec)", verified: true },
      { name: "Avionics Maintenance Records & STCs", verified: true },
      { name: "Phase / Letter Inspection Sign-off", verified: false },
    ],
  },
  {
    title: "Ownership & Pre-Purchase Documentation",
    items: [
      { name: "Title Search & Lien-Free Release Letter", verified: true },
      { name: "Aircraft Specification Sheet (Official)", verified: true },
      { name: "Pre-Purchase Inspection (PPI) Scope", verified: false },
    ],
  },
];

export default function AssetModal({
  asset,
  onClose,
  presentation = "modal",
  assetMode,
  switchableListings,
  onSwitchAsset,
  onOpenConversation,
}: AssetModalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("details");
  const [activeImage, setActiveImage] = useState(0);
  const [openGroups, setOpenGroups] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
  });
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [meetingDialogOpen, setMeetingDialogOpen] = useState(false);
  const [meetingPreferredTime, setMeetingPreferredTime] = useState("");
  const [meetingMessage, setMeetingMessage] = useState("");
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [dialogError, setDialogError] = useState<string | null>(null);
  const {
    showToast,
    user,
    savedListingIds,
    savedListingsLoading,
    pendingSavedListingIds,
    toggleSavedListing,
  } = useSite();
  const listingToSave =
    assetMode !== "asset" && isListingJet(asset) ? asset : null;
  const isSaved = listingToSave?.id ? savedListingIds.has(listingToSave.id) : false;
  const isSaving = listingToSave?.id
    ? pendingSavedListingIds.has(listingToSave.id)
    : false;

  const galleryAssets = useMemo(() => {
    if (!asset) return [];
    const allAssets: Asset[] = isSfItem(asset)
      ? [...sfFeatured, ...sfAlternative, ...sfAdditional]
      : jets;
    const selectedIndex = allAssets.findIndex((item) => item.name === asset.name);
    if (selectedIndex < 0) return [asset];
    return [
      ...allAssets.slice(selectedIndex),
      ...allAssets.slice(0, selectedIndex),
    ].slice(0, 4);
  }, [asset]);

  const exteriorImages = useMemo(() => {
    if (!asset) return [];
    if ("images" in asset && Array.isArray(asset.images) && asset.images.length > 0) {
      return asset.images.filter(Boolean);
    }
    if (asset.image && typeof asset.image === "string" && asset.image.trim()) {
      return [asset.image];
    }
    return galleryAssets.map((item) => item.image).filter(Boolean) as string[];
  }, [asset, galleryAssets]);

  const cabinImages = useMemo(() => {
    if (!asset) return [];
    if ("cabinImages" in asset && Array.isArray(asset.cabinImages) && asset.cabinImages.length > 0) {
      return asset.cabinImages.filter(Boolean);
    }
    return [];
  }, [asset]);

  const blueprintImages = useMemo(() => {
    if (!asset) return [];
    if ("blueprintImages" in asset && Array.isArray(asset.blueprintImages) && asset.blueprintImages.length > 0) {
      return asset.blueprintImages.filter(Boolean);
    }
    return [];
  }, [asset]);

  const photos = useMemo<PhotoItem[]>(() => {
    const list: PhotoItem[] = [];
    exteriorImages.forEach((url) => list.push({ url, label: "Exterior" }));
    cabinImages.forEach((url) => list.push({ url, label: "Cabin" }));
    blueprintImages.forEach((url) => list.push({ url, label: "Blueprint" }));
    if (list.length === 0 && asset?.image) {
      list.push({ url: asset.image, label: "Exterior" });
    }
    return list;
  }, [exteriorImages, cabinImages, blueprintImages, asset]);

  const specs = useMemo(() => {
    if (!asset) return null;
    return sfSpecsFor({
      name: asset.name,
      cat: asset.cat || "Light Jet",
      year: isSfItem(asset) ? asset.year : (asset.year || 2023),
    });
  }, [asset]);

  useEffect(() => {
    setActiveTab("details");
    setActiveImage(0);
    setMeetingDialogOpen(false);
    setReportDialogOpen(false);
    setMeetingPreferredTime("");
    setMeetingMessage("");
    setReportReason("");
    setDialogError(null);
  }, [asset]);

  const isPage = presentation === "page";
  const isAssetWindowForMemo = asset ? (assetMode ? assetMode === "asset" : isSfItem(asset)) : false;
  const variantForMemo = asset?.cat || "Aircraft";
  const overview = useMemo(
    () => (asset && isAssetWindowForMemo ? getAssetOverview(asset.name, variantForMemo) : null),
    [asset, isAssetWindowForMemo, variantForMemo],
  );

  if (!asset) return null;

  const { make, model } = getMakeAndModel(asset.name);
  const variant = variantForMemo;
  const year = isSfItem(asset) ? asset.year : (asset.year || specs?.year || 2023);
  const isAssetWindow = isAssetWindowForMemo;
  const sfDetails = isSfItem(asset) ? asset : null;

  const isVerified = !isAssetWindow && Boolean(
    ("verified" in asset && asset.verified) ||
      ("is_verified" in asset && (asset as unknown as { is_verified: boolean }).is_verified) ||
      ("verification_status" in asset &&
        ((asset as unknown as { verification_status: string }).verification_status === "verified" ||
          (asset as unknown as { verification_status: string }).verification_status === "approved"))
  );

  const isFeatured = !isAssetWindow && Boolean(
    ("featured" in asset && asset.featured) ||
      ("is_featured" in asset && (asset as unknown as { is_featured: boolean }).is_featured) ||
      ("featured_status" in asset && (asset as unknown as { featured_status: boolean }).featured_status)
  );

  const priceDisplay =
    ("price" in asset && asset.price && asset.price !== "$0.0M")
      ? asset.price
      : isAssetWindow
      ? overview?.avgMarketPrice || specs?.price || "Market Valuation N/A"
      : specs?.price || "Price on request";

  const descriptionText =
    ("description" in asset && asset.description)
      ? asset.description
      : isAssetWindow
      ? `Standardized manufacturer specification profile for the ${asset.name} (${variant}). Explore performance benchmarks, cabin configurations, and historical market valuations.`
      : `Exceptional ${variant.toLowerCase()} in carefully maintained condition. This aircraft combines outstanding performance, comfort and a refined cabin experience.`;

  const nextPhoto = () => {
    if (!photos.length) return;
    setActiveImage((curr) => (curr === photos.length - 1 ? 0 : curr + 1));
  };

  const prevPhoto = () => {
    if (!photos.length) return;
    setActiveImage((curr) => (curr === 0 ? photos.length - 1 : curr - 1));
  };

  const toggleGroup = (idx: number) => {
    setOpenGroups((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const activePhoto = photos[activeImage] || photos[0];

  const matchedSwitchIdx =
    isPage && !isAssetWindow && switchableListings && switchableListings.length > 1
      ? switchableListings.findIndex(
          (item) =>
            (asset.id && item.id === asset.id) ||
            item.name.toLowerCase() === asset.name.toLowerCase(),
        )
      : -1;

  const showListingSwitcher = Boolean(
    isPage &&
      !isAssetWindow &&
      (isVerified || isFeatured || matchedSwitchIdx >= 0) &&
      switchableListings &&
      switchableListings.length > 1 &&
      onSwitchAsset,
  );

  const activeSwitchIdx = matchedSwitchIdx >= 0 ? matchedSwitchIdx : 0;
  const totalSwitchable = switchableListings?.length ?? 0;
  const actionListingId =
    assetMode === "listing" ? asset.id : listingToSave?.id;
  const isAtFirst = activeSwitchIdx <= 0;
  const isAtLast = activeSwitchIdx >= totalSwitchable - 1;

  const handleActionError = (error: unknown, setInlineError?: (message: string) => void) => {
    if (error instanceof ApiError && error.status === 401) {
      const message = "Please sign in to continue.";
      showToast(message);
      setInlineError?.(message);
      router.push("/auth");
      return;
    }

    const message =
      error instanceof ApiError || error instanceof Error
        ? error.message
        : "Something went wrong. Please try again.";
    setInlineError?.(message);
    showToast(message);
  };

  const runAction = async <T,>(
    action: string,
    request: () => Promise<T>,
    onSuccess: (result: T) => void,
    setInlineError?: (message: string) => void,
  ) => {
    if (pendingAction) return;
    if (!user) {
      const message = "Please sign in to continue.";
      showToast(message);
      setInlineError?.(message);
      router.push("/auth");
      return;
    }

    setPendingAction(action);
    setInlineError?.("");
    try {
      const result = await request();
      onSuccess(result);
    } catch (error) {
      handleActionError(error, setInlineError);
    } finally {
      setPendingAction(null);
    }
  };

  const handleMeetingSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!actionListingId) {
      showToast("This aircraft does not have an active listing.");
      return;
    }
    const preferredTime = new Date(meetingPreferredTime);
    if (!meetingPreferredTime || Number.isNaN(preferredTime.getTime())) {
      setDialogError("Choose a valid preferred meeting time.");
      return;
    }

    void runAction(
      "meeting",
      () =>
        requestListingMeeting(actionListingId, {
          preferred_time: preferredTime.toISOString(),
          ...(meetingMessage.trim() ? { message: meetingMessage.trim() } : {}),
        }),
      () => {
        setMeetingDialogOpen(false);
        setMeetingPreferredTime("");
        setMeetingMessage("");
        showToast(`Meeting request sent for ${model}.`);
      },
      setDialogError,
    );
  };

  const handleReportSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!actionListingId) {
      showToast("This aircraft does not have an active listing.");
      return;
    }
    if (reportReason.trim().length < 3) {
      setDialogError("Enter a reason with at least 3 characters.");
      return;
    }
    void runAction(
      "report",
      () => reportListing(actionListingId, reportReason.trim()),
      () => {
        setReportDialogOpen(false);
        setReportReason("");
        showToast("Report submitted for review.");
      },
      setDialogError,
    );
  };

  const handleStepListing = (delta: number) => {
    if (!switchableListings || !onSwitchAsset || totalSwitchable <= 1) return;
    const nextIdx = Math.max(0, Math.min(totalSwitchable - 1, activeSwitchIdx + delta));
    if (nextIdx === activeSwitchIdx) return;
    const target = switchableListings[nextIdx];
    if (target) onSwitchAsset(target);
  };

  return (
    <AnimatePresence>
      {asset && (
        <motion.div
          className={isPage ? "asset-details-page" : "modal-backdrop open"}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={isPage ? undefined : (e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {isPage && (
            <div className="asset-details-topbar">
              <button type="button" className="asset-details-back" onClick={onClose}>
                {isAssetWindow ? "← Back to Match Your Jet" : "← Back to marketplace"}
              </button>

              {showListingSwitcher && (
                <div className="asset-details-right-stack">
                  <div className="asset-details-switcher" aria-label="Switch verified or featured listings">
                    <button
                      type="button"
                      className="asset-switcher-btn"
                      disabled={isAtFirst}
                      onClick={() => handleStepListing(-1)}
                      aria-label="Previous listing"
                    >
                      ‹ Prev
                    </button>
                    <span className="asset-switcher-count">
                      {String(activeSwitchIdx + 1).padStart(2, "0")} / {String(totalSwitchable).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      className="asset-switcher-btn"
                      disabled={isAtLast}
                      onClick={() => handleStepListing(1)}
                      aria-label="Next listing"
                    >
                      Next ›
                    </button>
                  </div>

                  <button
                    type="button"
                    className="asset-dial-filter-btn"
                    onClick={() => router.push("/listings")}
                  >
                    Filter Fleet by Dials →
                  </button>
                </div>
              )}
            </div>
          )}
          <motion.div
            className="asset-modal-v2"
            role={isPage ? undefined : "dialog"}
            aria-modal={isPage ? undefined : true}
            aria-label={`Asset details: ${model}`}
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Card 1: Centered Hero Image Section */}
            <div className="asset-modal-hero">
              {activePhoto?.url ? (
                <img
                  src={activePhoto.url}
                  alt={asset.name}
                  className="asset-modal-image"
                />
              ) : (
                <div className="asset-modal-image-placeholder">No image available</div>
              )}

              {/* Status Badges */}
              <div className="asset-modal-badges">
                {isAssetWindow ? (
                  <>
                    <span className="asset-modal-pill">MANUFACTURER ASSET</span>
                    {sfDetails?.productionStatus && (
                      <span className="asset-modal-pill">{sfDetails.productionStatus.toUpperCase()}</span>
                    )}
                  </>
                ) : (
                  <>
                    {isVerified && <span className="asset-modal-pill verified">✓ VERIFIED</span>}
                    {isFeatured && <span className="asset-modal-pill featured">★ FEATURED</span>}
                  </>
                )}
              </div>

              {/* Close Button */}
              <button
                className="close-x"
                type="button"
                aria-label="Close asset details"
                onClick={onClose}
              >
                ✕
              </button>

              {/* Photo Navigation */}
              {photos.length > 1 && (
                <>
                  <button
                    className="asset-modal-arrow previous"
                    type="button"
                    aria-label="Previous photo"
                    onClick={prevPhoto}
                  >
                    ‹
                  </button>
                  <button
                    className="asset-modal-arrow next"
                    type="button"
                    aria-label="Next photo"
                    onClick={nextPhoto}
                  >
                    ›
                  </button>

                  <div className="asset-modal-carousel">
                    {photos.map((p, i) => (
                      <button
                        key={p.url + i}
                        type="button"
                        className={`carousel-dot ${i === activeImage ? "active" : ""}`}
                        onClick={() => setActiveImage(i)}
                        title={`${p.label} (${i + 1}/${photos.length})`}
                        aria-label={`Photo ${i + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}

              {/* Photo View Label Indicator */}
              {photos.length > 1 && activePhoto?.label && (
                <div
                  style={{
                    position: "absolute",
                    top: 18,
                    right: 60,
                    zIndex: 4,
                    background: "rgba(0, 0, 0, 0.6)",
                    border: "1px solid rgba(255, 255, 255, 0.2)",
                    borderRadius: 999,
                    padding: "4px 10px",
                    fontSize: 10,
                    fontWeight: 700,
                    color: "var(--accent-blue-strong)",
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                  }}
                >
                  {activePhoto.label} ({activeImage + 1}/{photos.length})
                </div>
              )}

              {/* Asking Price / Estimated Market Valuation */}
              <div className="asset-modal-price">
                <span>{isAssetWindow ? "EST. MARKET VALUE" : "ASKING PRICE"}</span>
                <strong>{priceDisplay}</strong>
                <em>{isAssetWindow ? (sfDetails?.productionStatus || "REFERENCE SPEC") : "AVAILABLE"}</em>
              </div>
            </div>

            {/* Card 2: Details, Documents & Actions */}
            <div className="asset-modal-body-card">
              {/* Navigation Tabs */}
              <div className="asset-modal-tabs">
              <button
                type="button"
                className={`asset-modal-tab ${activeTab === "details" ? "active" : ""}`}
                onClick={() => setActiveTab("details")}
              >
                {isAssetWindow ? "MANUFACTURER SPECIFICATIONS" : "ASSET DETAILS"}
              </button>
              {!isAssetWindow && (
                <button
                  type="button"
                  className={`asset-modal-tab ${activeTab === "documents" ? "active" : ""}`}
                  onClick={() => setActiveTab("documents")}
                >
                  DOCUMENTS
                </button>
              )}
            </div>

            {/* Main Content Area */}
            <div className="asset-modal-content">
              {activeTab === "details" || isAssetWindow ? (
                <div className="details-panel">
                  {/* Left Column: Asset or Listing Specs */}
                  <div className="details-column">
                    <span className="modal-kicker">
                      {isAssetWindow ? "MANUFACTURER OVERVIEW" : "ASSET DETAILS"}
                    </span>
                    <h2>{model}</h2>
                    <p className="asset-subtitle">
                      {variant}
                      {year ? ` · ${isAssetWindow ? `Introduced ${year}` : year}` : ""}
                    </p>

                    <div className="modal-spec-grid">
                      <div>
                        <small>{isAssetWindow ? "MANUFACTURER" : "MAKE"}</small>
                        <strong>{make}</strong>
                      </div>
                      <div>
                        <small>MODEL</small>
                        <strong>{model}</strong>
                      </div>
                      <div>
                        <small>{isAssetWindow ? "CATEGORY" : "VARIANT"}</small>
                        <strong>{variant}</strong>
                      </div>
                      <div>
                        <small>{isAssetWindow ? "LAUNCH YEAR" : "YEAR"}</small>
                        <strong>{year || overview?.launchYear || "—"}</strong>
                      </div>
                      <div>
                        <small>ENGINE</small>
                        <strong>{sfDetails?.engine || overview?.engine || specs?.engine || "Factory Turbine"}</strong>
                      </div>
                      <div>
                        <small>{isAssetWindow ? "MAX PAX" : "SEATS"}</small>
                        <strong>{sfDetails?.passengerCapacity || overview?.passengers || specs?.passengers || 6} pax</strong>
                      </div>
                      <div>
                        <small>RANGE</small>
                        <strong>{(sfDetails?.rangeNm || overview?.range || specs?.range || 2128).toLocaleString()} NM</strong>
                      </div>
                      <div>
                        <small>CRUISE</small>
                        <strong>{sfDetails?.cruiseSpeed || specs?.cruise || 429} kt</strong>
                      </div>
                    </div>
                  </div>

                  {/* Right Column */}
                  <div className="details-column">
                    <span className="modal-kicker">
                      {isAssetWindow ? "MODEL PROFILE" : "DESCRIPTION"}
                    </span>
                    <p className="asset-description">{descriptionText}</p>

                    {isAssetWindow ? (
                      <div className="reason-box">
                        <small>CABIN CONFIGURATIONS</small>
                        <em>{(overview?.cabinOptions || ["Executive Layout", "Conference Club"]).join(" · ")}</em>
                      </div>
                    ) : (
                      <div className="reason-box">
                        <small>REASON FOR SELLING</small>
                        <em>Owner upgrading to larger platform</em>
                      </div>
                    )}

                    <div className="mini-spec-grid">
                      <div>
                        <small>{isAssetWindow && sfDetails?.cabinVolume ? "CABIN VOLUME" : "CABIN LENGTH"}</small>
                        <strong>
                          {isAssetWindow && sfDetails?.cabinVolume
                            ? `${sfDetails.cabinVolume} cu ft`
                            : `${specs?.cabin || 18} ft`}
                        </strong>
                      </div>
                      <div>
                        <small>{isAssetWindow && sfDetails?.mtowKg ? "MTOW" : "CABIN HEIGHT"}</small>
                        <strong>
                          {isAssetWindow && sfDetails?.mtowKg
                            ? `${sfDetails.mtowKg.toLocaleString()} kg`
                            : "4.8 ft"}
                        </strong>
                      </div>
                      <div>
                        <small>MAX ALTITUDE</small>
                        <strong>FL{specs?.maxAlt || 450}</strong>
                      </div>
                      <div>
                        <small>{isAssetWindow ? "PRODUCTION" : "LOCATION"}</small>
                        <strong>
                          {isAssetWindow
                            ? sfDetails?.productionStatus || overview?.lastProduction || "Active"
                            : asset.loc || "Worldwide"}
                        </strong>
                      </div>
                    </div>

                    <div className="asset-detail-badges">
                      {isVerified && <span>✓ VERIFIED</span>}
                      <span>{variant.toUpperCase()}</span>
                      {isAssetWindow && sfDetails?.productionStatus && (
                        <span>{sfDetails.productionStatus.toUpperCase()}</span>
                      )}
                    </div>

                    {isAssetWindow ? (
                      <div className="health-row">
                        <div>
                          <small>BRAND-NEW RANGE</small>
                          <strong>{overview?.brandNewPriceRange || priceDisplay}</strong>
                        </div>
                        <div>
                          <small>PRE-OWNED MARKET</small>
                          <strong>{overview?.usedPriceRange || "Varies by year"}</strong>
                        </div>
                      </div>
                    ) : (
                      <div className="health-row">
                        <div>
                          <small>TOTAL FLIGHT HOURS</small>
                          <strong>{specs?.hours || 300} hrs</strong>
                        </div>
                        <div>
                          <div className="health-score">
                            <b>{specs?.health || 98}</b>
                            <span>
                              HEALTH SCORE
                              <strong>Excellent</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="documents-panel-v2">
                  {defaultDocumentGroups.map((group, gIdx) => (
                    <div key={group.title} className="document-group">
                      <button
                        type="button"
                        className="document-heading"
                        onClick={() => toggleGroup(gIdx)}
                      >
                        <span>{group.title}</span>
                        <b>{openGroups[gIdx] ? "−" : "+"}</b>
                      </button>
                      {openGroups[gIdx] && (
                        <div className="document-list">
                          {group.items.map((doc) => (
                            <div
                              key={doc.name}
                              className={`document-row ${doc.verified ? "verified" : "pending"}`}
                            >
                              <span>{doc.name}</span>
                              {doc.verified ? <b>✓ Verified</b> : <i>● Pending Review</i>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Action Buttons */}
            <div className="asset-modal-actions">
              {listingToSave && (
                <button
                  type="button"
                  className={`save-button ${isSaved ? "saved" : ""}`}
                  disabled={savedListingsLoading || isSaving}
                  onClick={() => void toggleSavedListing(listingToSave)}
                >
                  <span>{isSaved ? "♥" : "♡"}</span>{" "}
                  {savedListingsLoading ? "Checking..." : isSaving ? "Updating..." : isSaved ? "Saved" : "Save"}
                </button>
              )}

              {isAssetWindow ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      router.push(`/listings?model=${encodeURIComponent(asset.name)}`);
                    }}
                  >
                    Find This Aircraft →
                  </button>

                  <button
                    type="button"
                    className="start-acquisition-button"
                    disabled={pendingAction !== null}
                    onClick={() =>
                      void runAction(
                        "sourcing",
                        () => requestAircraftSourcing(asset.name),
                        () => showToast(`Sourcing request sent for ${model}.`),
                      )
                    }
                  >
                    {pendingAction === "sourcing" ? "Sending..." : "Request Sourcing →"}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={pendingAction !== null || !actionListingId}
                    onClick={() => {
                      if (!actionListingId) return;
                      void runAction(
                        "chat",
                        () => startListingConversation(actionListingId),
                        (conversation) => {
                          showToast(`Conversation opened for ${model}.`);
                          onOpenConversation?.(conversation.id);
                        },
                      );
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    {pendingAction === "chat" ? "Opening..." : "Chat"}
                  </button>

                  <button
                    type="button"
                    disabled={pendingAction !== null || !actionListingId}
                    onClick={() => {
                      setDialogError(null);
                      setMeetingDialogOpen(true);
                    }}
                  >
                    {pendingAction === "meeting" ? "Sending..." : "Organize Meeting"}
                  </button>

                  <button
                    type="button"
                    className="start-acquisition-button"
                    disabled={pendingAction !== null || !actionListingId}
                    onClick={() => {
                      if (!actionListingId) return;
                      void runAction(
                        "acquisition",
                        () => startListingAcquisition(actionListingId),
                        () => showToast(`Acquisition started for ${model}.`),
                      );
                    }}
                  >
                    {pendingAction === "acquisition" ? "Starting..." : "Start Acquisition →"}
                  </button>

                  <button
                    type="button"
                    className="report-button"
                    onClick={() => {
                      setDialogError(null);
                      setReportDialogOpen(true);
                    }}
                    disabled={pendingAction !== null || !actionListingId}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                      <line x1="4" y1="22" x2="4" y2="15" />
                    </svg>
                    {pendingAction === "report" ? "Submitting..." : "Report"}
                  </button>
                </>
              )}
              </div>
            </div>
          </motion.div>
          <AnimatePresence>
            {(meetingDialogOpen || reportDialogOpen) && (
              <motion.div
                className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(event) => {
                  if (event.target === event.currentTarget && !pendingAction) {
                    setMeetingDialogOpen(false);
                    setReportDialogOpen(false);
                  }
                }}
              >
                {meetingDialogOpen ? (
                  <motion.form
                    className="w-full max-w-md rounded-xl border border-white/15 bg-[#111318] p-6 text-white shadow-2xl"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="meeting-request-title"
                    onSubmit={handleMeetingSubmit}
                    initial={{ scale: 0.96, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.96, opacity: 0 }}
                  >
                    <h2 id="meeting-request-title" className="mb-4 text-lg font-semibold">Organize a Meeting</h2>
                    <label className="mb-3 block text-sm">
                      Preferred time
                      <input
                        type="datetime-local"
                        required
                        value={meetingPreferredTime}
                        onChange={(event) => setMeetingPreferredTime(event.target.value)}
                        className="mt-1 block w-full rounded-md border border-white/20 bg-black/30 p-2 text-white"
                      />
                    </label>
                    <label className="mb-4 block text-sm">
                      Message <span className="text-white/50">(optional)</span>
                      <textarea
                        value={meetingMessage}
                        onChange={(event) => setMeetingMessage(event.target.value)}
                        maxLength={2000}
                        rows={3}
                        className="mt-1 block w-full resize-y rounded-md border border-white/20 bg-black/30 p-2 text-white"
                      />
                    </label>
                    {dialogError && <p role="alert" className="mb-3 text-sm text-red-300">{dialogError}</p>}
                    <div className="flex justify-end gap-2">
                      <button type="button" disabled={pendingAction !== null} onClick={() => setMeetingDialogOpen(false)}>
                        Cancel
                      </button>
                      <button type="submit" disabled={pendingAction !== null}>
                        {pendingAction === "meeting" ? "Sending..." : "Send request"}
                      </button>
                    </div>
                  </motion.form>
                ) : (
                  <motion.form
                    className="w-full max-w-md rounded-xl border border-white/15 bg-[#111318] p-6 text-white shadow-2xl"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="listing-report-title"
                    onSubmit={handleReportSubmit}
                    initial={{ scale: 0.96, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.96, opacity: 0 }}
                  >
                    <h2 id="listing-report-title" className="mb-4 text-lg font-semibold">Report this listing</h2>
                    <label className="mb-4 block text-sm">
                      Reason
                      <textarea
                        required
                        minLength={3}
                        maxLength={2000}
                        rows={4}
                        value={reportReason}
                        onChange={(event) => setReportReason(event.target.value)}
                        className="mt-1 block w-full resize-y rounded-md border border-white/20 bg-black/30 p-2 text-white"
                      />
                    </label>
                    {dialogError && <p role="alert" className="mb-3 text-sm text-red-300">{dialogError}</p>}
                    <div className="flex justify-end gap-2">
                      <button type="button" disabled={pendingAction !== null} onClick={() => setReportDialogOpen(false)}>
                        Cancel
                      </button>
                      <button type="submit" disabled={pendingAction !== null}>
                        {pendingAction === "report" ? "Submitting..." : "Submit report"}
                      </button>
                    </div>
                  </motion.form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}