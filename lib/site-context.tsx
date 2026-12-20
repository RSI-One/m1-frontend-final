"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import { getSavedListings, saveListing, unsaveListing } from "./api/listings";
import { Jet } from "./types";

// ---- Minimal backend types (trimmed to the fields the UI actually uses) ----

export interface UserRead {
  id: string;
  username: string;
  email: string;
  role: "general" | "seller" | "partner_member" | "admin";
  status: "pending" | "active" | "suspended";
  email_verified_at: string | null;
  seller_mode_active: boolean;
  organization_id: string | null;
  is_flagged: boolean;
  created_at: string;
}

export interface UserProfileRead {
  user_id: string;
  full_name: string | null;
  company_name: string | null;
  location: string | null;
  profile_picture_url: string | null;
  bio: string | null;
  phone_number: string | null;
  role?: string;
  status?: string;
}

export type Theme = "dark" | "light";

interface SiteContextValue {
  theme: Theme;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  search: string;
  setSearch: (v: string) => void;
  committedSearch: string;
  commitSearch: (v: string) => void;
  clearCommittedSearch: () => void;
  didYouMean: string | null;
  setDidYouMean: (v: string | null) => void;
  activeSuggestions: string[];
  setActiveSuggestions: (v: string[]) => void;
  maxBudget: number;
  setMaxBudget: (v: number) => void;
  jetType: string;
  setJetType: (v: string) => void;
  minPassengers: number;
  setMinPassengers: (v: number) => void;
  minRange: number;
  setMinRange: (v: number) => void;
  minYear: number;
  setMinYear: (v: number) => void;
  showAllListings: boolean;
  toggleShowAllListings: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
  filterDrawerOpen: boolean;
  setFilterDrawerOpen: (v: boolean) => void;
  isFilterActive: boolean;

  // --- backend-connected state ---
  user: UserRead | null;
  profile: UserProfileRead | null;
  isAuthLoading: boolean;
  unreadCount: number;
  refreshUser: () => Promise<void>;
  refreshUnreadCount: () => Promise<void>;
  setUser: (u: UserRead | null) => void;
  setProfile: (p: UserProfileRead | null) => void;
  logoutLocally: () => void;
  savedListings: Jet[];
  savedListingIds: ReadonlySet<string>;
  savedListingsLoading: boolean;
  savedListingsError: string | null;
  pendingSavedListingIds: ReadonlySet<string>;
  refreshSavedListings: () => Promise<void>;
  toggleSavedListing: (listing: Jet) => Promise<void>;
}

const SiteContext = createContext<SiteContextValue | null>(null);
export const BUDGET_MIN = 5;
export const BUDGET_MAX = 85;

export function SiteProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");
  const [search, setSearchState] = useState("");
  const [committedSearch, setCommittedSearch] = useState("");
  const [didYouMean, setDidYouMean] = useState<string | null>(null);
  const [activeSuggestions, setActiveSuggestions] = useState<string[]>([]);
  const [maxBudget, setMaxBudget] = useState(BUDGET_MAX);
  const [showAllListings, setShowAllListings] = useState(false);
  const [jetType, setJetType] = useState("");
  const [minPassengers, setMinPassengers] = useState(0);
  const [minRange, setMinRange] = useState(0);
  const [minYear, setMinYear] = useState(2010);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [user, setUser] = useState<UserRead | null>(null);
  const [profile, setProfile] = useState<UserProfileRead | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const [savedListings, setSavedListings] = useState<Jet[]>([]);
  const [savedListingsLoading, setSavedListingsLoading] = useState(true);
  const [savedListingsError, setSavedListingsError] = useState<string | null>(null);
  const [pendingSavedListingIds, setPendingSavedListingIds] = useState<Set<string>>(new Set());
  const savedListingRequestId = useRef(0);
  const savedListingIds = useMemo(
    () => new Set(savedListings.map((listing) => listing.id).filter((id): id is string => Boolean(id))),
    [savedListings],
  );

  // Theme synchronization with localStorage and documentElement
  useEffect(() => {
    try {
      const saved = localStorage.getItem("m1_theme") as Theme | null;
      if (saved === "light" || saved === "dark") {
        setThemeState(saved);
        document.documentElement.classList.toggle("light", saved === "light");
        document.documentElement.classList.toggle("dark", saved === "dark");
        document.documentElement.setAttribute("data-theme", saved);
      } else {
        document.documentElement.classList.remove("light");
        document.documentElement.classList.add("dark");
        document.documentElement.setAttribute("data-theme", "dark");
      }
    } catch {
      // ignore
    }
  }, []);

  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);
    try {
      localStorage.setItem("m1_theme", nextTheme);
    } catch {
      // ignore
    }
    document.documentElement.classList.toggle("light", nextTheme === "light");
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    document.documentElement.setAttribute("data-theme", nextTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === "light" ? "dark" : "light";
      try {
        localStorage.setItem("m1_theme", next);
      } catch {
        // ignore
      }
      document.documentElement.classList.toggle("light", next === "light");
      document.documentElement.classList.toggle("dark", next === "dark");
      document.documentElement.setAttribute("data-theme", next);
      return next;
    });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const setSearch = useCallback((v: string) => {
    setSearchState(v);
    if (!v.trim()) {
      setCommittedSearch("");
      setDidYouMean(null);
      setActiveSuggestions([]);
    }
  }, []);

  const commitSearch = useCallback((v: string) => {
    setCommittedSearch(v.trim());
  }, []);

  const clearCommittedSearch = useCallback(() => {
    setCommittedSearch("");
  }, []);

  const toggleShowAllListings = useCallback(() => {
    setShowAllListings((prev) => {
      const next = !prev;
      showToast(next ? "Showing all listings." : "Showing featured listings only.");
      return next;
    });
  }, [showToast]);

  // GET /auth/me + GET /profile/me
  const refreshUser = useCallback(async () => {
    setIsAuthLoading(true);
    try {
      const [meRes, profileRes] = await Promise.allSettled([
        api.get<UserRead>("/auth/me"),
        api.get<UserProfileRead>("/profile/me"),
      ]);
      setUser(meRes.status === "fulfilled" ? meRes.value : null);
      setProfile(profileRes.status === "fulfilled" ? profileRes.value : null);
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  const refreshSavedListings = useCallback(async () => {
    const requestId = ++savedListingRequestId.current;
    if (!user) {
      setSavedListings([]);
      setSavedListingsError(null);
      setSavedListingsLoading(false);
      return;
    }

    setSavedListingsLoading(true);
    setSavedListingsError(null);
    try {
      const listings = await getSavedListings();
      if (savedListingRequestId.current === requestId) {
        setSavedListings(listings);
      }
    } catch (error) {
      if (savedListingRequestId.current === requestId) {
        const message = error instanceof Error ? error.message : "Couldn't load saved listings.";
        setSavedListingsError(message);
        showToast(message);
      }
    } finally {
      if (savedListingRequestId.current === requestId) {
        setSavedListingsLoading(false);
      }
    }
  }, [user, showToast]);

  const toggleSavedListing = useCallback(async (listing: Jet) => {
    const listingId = listing.id;
    if (!user) {
      showToast("Sign in to save aircraft listings.");
      return;
    }
    if (!listingId) {
      showToast("This aircraft isn't an available listing.");
      return;
    }
    if (savedListingsLoading || pendingSavedListingIds.has(listingId)) return;

    const wasSaved = savedListingIds.has(listingId);
    setPendingSavedListingIds((current) => new Set(current).add(listingId));
    setSavedListings((current) =>
      wasSaved
        ? current.filter((saved) => saved.id !== listingId)
        : [listing, ...current.filter((saved) => saved.id !== listingId)],
    );

    try {
      if (wasSaved) {
        await unsaveListing(listingId);
        showToast(`Removed ${listing.name} from saved.`);
      } else {
        await saveListing(listingId);
        showToast(`Saved ${listing.name} to your fleet.`);
      }
    } catch (error) {
      setSavedListings((current) =>
        wasSaved
          ? current.some((saved) => saved.id === listingId)
            ? current
            : [listing, ...current]
          : current.filter((saved) => saved.id !== listingId),
      );
      showToast(error instanceof Error ? error.message : "Couldn't update saved listings.");
    } finally {
      setPendingSavedListingIds((current) => {
        const next = new Set(current);
        next.delete(listingId);
        return next;
      });
    }
  }, [user, savedListingsLoading, pendingSavedListingIds, savedListingIds, showToast]);

  // GET /unread/count
  const refreshUnreadCount = useCallback(async () => {
    try {
      const res = await api.get<{ unread_count: number }>("/unread/count");
      setUnreadCount(res.unread_count ?? 0);
    } catch {
      // Non-fatal — leave last known count in place.
    }
  }, []);

  // Clears all client-side auth state immediately, without waiting on
  // a network round trip. Call this right after the logout API call
  // (success or failure) so the UI reflects "logged out" instantly.
  const logoutLocally = useCallback(() => {
    setUser(null);
    setProfile(null);
    setUnreadCount(0);
    savedListingRequestId.current += 1;
    setSavedListings([]);
    setSavedListingsLoading(false);
    setSavedListingsError(null);
    setPendingSavedListingIds(new Set());
    if (typeof window !== "undefined") {
      localStorage.removeItem("user_id");
    }
  }, []);

  useEffect(() => {
    refreshUser();
    refreshUnreadCount();
  }, [refreshUser, refreshUnreadCount]);

  useEffect(() => {
    if (!isAuthLoading) void refreshSavedListings();
  }, [isAuthLoading, refreshSavedListings]);

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      search,
      setSearch,
      committedSearch,
      commitSearch,
      clearCommittedSearch,
      didYouMean,
      setDidYouMean,
      activeSuggestions,
      setActiveSuggestions,
      maxBudget,
      setMaxBudget,
      showAllListings,
      jetType,
      setJetType,
      minPassengers,
      setMinPassengers,
      minRange,
      setMinRange,
      minYear,
      setMinYear,
      toggleShowAllListings,
      toast,
      showToast,
      filterDrawerOpen,
      setFilterDrawerOpen,
      isFilterActive:
        maxBudget < BUDGET_MAX ||
        Boolean(jetType) ||
        minPassengers > 0 ||
        minRange > 0 ||
        minYear > 2010,
      user,
      profile,
      isAuthLoading,
      unreadCount,
      refreshUser,
      refreshUnreadCount,
      setUser,
      setProfile,
      logoutLocally,
      savedListings,
      savedListingIds,
      savedListingsLoading,
      savedListingsError,
      pendingSavedListingIds,
      refreshSavedListings,
      toggleSavedListing,
    }),
    [
      theme,
      setTheme,
      toggleTheme,
      search,
      setSearch,
      committedSearch,
      commitSearch,
      clearCommittedSearch,
      didYouMean,
      activeSuggestions,
      maxBudget,
      showAllListings,
      jetType,
      minPassengers,
      minRange,
      minYear,
      toggleShowAllListings,
      toast,
      showToast,
      filterDrawerOpen,
      setFilterDrawerOpen,
      user,
      profile,
      isAuthLoading,
      unreadCount,
      refreshUser,
      refreshUnreadCount,
      logoutLocally,
      savedListings,
      savedListingIds,
      savedListingsLoading,
      savedListingsError,
      pendingSavedListingIds,
      refreshSavedListings,
      toggleSavedListing,
    ]
  );

  return <SiteContext.Provider value={value}>{children}</SiteContext.Provider>;
}

export function useSite() {
  const ctx = useContext(SiteContext);
  if (!ctx) throw new Error("useSite must be used within SiteProvider");
  return ctx;
}

export function parsePriceToM(price: string): number {
  const n = parseFloat(price.replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}