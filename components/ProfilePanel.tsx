"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getMe, logout, UserRead } from "@/lib/api/auth";
import {
  getMyProfile,
  uploadMyProfilePhoto,
  UserProfileRead,
} from "@/lib/api/profile";
import { ApiError } from "@/lib/api/client";
import { useSite } from "@/lib/site-context";

interface CombinedProfile {
  fullName: string;
  companyName: string;
  location: string;
  phoneNumber: string;
  bio: string;
  profilePictureUrl: string | null;
  username: string;
  email: string;
  role: string;
  status: string;
  joinedAt: string;
}

function toCombined(
  user: UserRead | null,
  profile: UserProfileRead | null
): CombinedProfile {
  const username = user?.username || "member";
  const defaultName = username.charAt(0).toUpperCase() + username.slice(1);
  return {
    fullName: profile?.full_name || defaultName,
    companyName: profile?.company_name ?? "",
    location: profile?.location ?? "",
    phoneNumber: profile?.phone_number ?? "",
    bio: profile?.bio ?? "",
    profilePictureUrl: profile?.profile_picture_url || null,
    username: username,
    email: user?.email ?? "",
    role: (user?.role || "GENERAL").toUpperCase(),
    status: (user?.status || "ACTIVE").toUpperCase(),
    joinedAt: user?.created_at
      ? new Date(user.created_at as string).toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        })
      : "2026",
  };
}

/* ─── Profile Panel ─────────────────────────────────────── */
export default function ProfilePanel({
  onClose,
  onOpenNotifications,
}: {
  onClose: () => void;
  onOpenNotifications?: () => void;
}) {
  const router = useRouter();
  const { logoutLocally } = useSite();

  const [profile, setProfile] = useState<CombinedProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    // TEMP: Auth bypass for local preview
    if (process.env.NEXT_PUBLIC_BYPASS_AUTH === "true") {
      setProfile({
        fullName: "Local Preview User",
        companyName: "M1 Partner",
        location: "Geneva, Switzerland",
        phoneNumber: "+41 22 000 0000",
        bio: "Local preview mode active",
        profilePictureUrl: null,
        username: "preview_user",
        email: "preview@m-1.tech",
        role: "PREVIEW",
        status: "ACTIVE",
        joinedAt: "Nov 2026",
      });
      setLoading(false);
      return;
    }

    try {
      let user: UserRead | null = null;
      let prof: UserProfileRead | null = null;

      try {
        user = await getMe();
      } catch (uErr: any) {
        console.warn("Could not fetch user via getMe:", uErr);
      }

      try {
        prof = await getMyProfile();
      } catch (pErr: any) {
        console.warn("Could not fetch profile via getMyProfile:", pErr);
      }

      if (!user && !prof) {
        throw new Error("No active session or profile found. Please sign in.");
      }

      setProfile(toCombined(user, prof));
    } catch (err: any) {
      const msg =
        err instanceof ApiError
          ? err.message
          : err?.message || "Failed to load profile.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handlePhotoChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);

    try {
      const updated = await uploadMyProfilePhoto(file);
      setProfile((p) =>
        p
          ? {
              ...p,
              profilePictureUrl: updated.profile_picture_url,
            }
          : p
      );
    } catch (err: any) {
      setError(
        err instanceof ApiError ? err.message : "Failed to upload photo."
      );
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);

    try {
      await logout();
    } catch (err) {
      console.warn("Backend logout error:", err);
    } finally {
      if (typeof window !== "undefined") {
        localStorage.removeItem("m1_access_token");
        localStorage.removeItem("user_id");
      }
      logoutLocally();
      setLoggingOut(false);
      onClose();
      router.push("/auth");
    }
  };

  // ─── LOADING STATE ───
  if (loading) {
    return (
      <div
        className="profile-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Profile"
      >
        <div className="pp-topbar">
          <span className="pp-label">My Profile</span>
          <button
            className="pp-close"
            onClick={onClose}
            aria-label="Close profile"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div style={{ padding: "32px 20px", textAlign: "center", color: "var(--text-dim)" }}>
          <div
            style={{
              width: 32,
              height: 32,
              border: "3px solid var(--hairline)",
              borderTopColor: "var(--accent-blue)",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
              margin: "0 auto 12px",
            }}
          />
          <p style={{ margin: 0, fontSize: 13, fontWeight: 500 }}>Loading profile details...</p>
        </div>
      </div>
    );
  }

  // ─── ERROR OR NOT LOGGED IN STATE ───
  if (error || !profile) {
    return (
      <div
        className="profile-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Profile"
      >
        <div className="pp-topbar">
          <span className="pp-label">My Profile</span>

          <button
            className="pp-close"
            onClick={onClose}
            aria-label="Close profile"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div style={{ padding: "20px 22px 10px" }}>
          <div
            style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.25)",
              borderRadius: 12,
              padding: "12px 14px",
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--danger)", fontWeight: 600, fontSize: 13 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              Profile Notice
            </div>
            <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--text-dim)", lineHeight: 1.4 }}>
              {error || "Your session could not be verified."}
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push("/auth");
              }}
              style={{
                width: "100%",
                height: 40,
                borderRadius: 8,
                background: "var(--accent-blue)",
                color: "#ffffff",
                fontSize: 13,
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
              }}
            >
              Sign In to Your Account
            </button>

            <button
              type="button"
              onClick={loadData}
              style={{
                width: "100%",
                height: 38,
                borderRadius: 8,
                background: "var(--panel-2)",
                color: "var(--text)",
                fontSize: 13,
                fontWeight: 600,
                border: "1px solid var(--hairline)",
                cursor: "pointer",
              }}
            >
              Retry
            </button>
          </div>
        </div>

        {/* ALWAYS SHOW LOGOUT OPTION */}
        <div className="pp-actions-row" style={{ paddingTop: 14 }}>
          <button
            className="pp-logout-btn"
            onClick={handleLogout}
            disabled={loggingOut}
            style={{
              background: "linear-gradient(145deg, #b91c1c, #991b1b)",
              color: "#ffffff",
              border: "1px solid rgba(185, 28, 28, 0.4)",
              boxShadow: "0 4px 12px rgba(185, 28, 28, 0.25)",
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              style={{ marginRight: 6 }}
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      </div>
    );
  }

  // ─── FULL PROFILE DISPLAY ───
  const infoRows = [
    {
      label: "Email Address",
      value: profile.email || "—",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      ),
    },
    {
      label: "Username",
      value: `@${profile.username}`,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      ),
    },
    {
      label: "Phone Number",
      value: profile.phoneNumber || "—",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      ),
    },
    {
      label: "Company",
      value: profile.companyName || "—",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
          <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
        </svg>
      ),
    },
    {
      label: "Location",
      value: profile.location || "—",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      ),
    },
    {
      label: "Membership Status",
      value: `${profile.role} · ${profile.status}`,
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ),
    },
    {
      label: "Member Since",
      value: profile.joinedAt || "—",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      ),
    },
  ];

  return (
    <div
      className="profile-panel"
      role="dialog"
      aria-modal="true"
      aria-label="Profile"
    >
      {/* Top Bar */}
      <div className="pp-topbar">
        <span className="pp-label">My Profile</span>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {onOpenNotifications && (
            <button
              type="button"
              className="pp-notif-btn"
              onClick={onOpenNotifications}
              title="Notifications"
              aria-label="Notifications"
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                border: "1px solid var(--hairline)",
                background: "var(--panel-2)",
                display: "grid",
                placeItems: "center",
                color: "var(--text-dim)",
                cursor: "pointer",
                position: "relative",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span
                style={{
                  position: "absolute",
                  top: 5,
                  right: 5,
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  backgroundColor: "var(--accent-blue)",
                }}
              />
            </button>
          )}

          <button
            className="pp-close"
            onClick={onClose}
            aria-label="Close profile"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Profile Hero */}
      <div className="pp-hero">
        <div className="pp-avatar-wrap">
          <img
            src={
              profile.profilePictureUrl ||
              "https://randomuser.me/api/portraits/men/32.jpg"
            }
            alt={profile.fullName || profile.username}
            className="pp-avatar"
          />

          <button
            className="ep-avatar-change"
            title="Change photo"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingPhoto}
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: "none" }}
            onChange={handlePhotoChange}
          />

          <span className="pp-status-dot" />
        </div>

        <div className="pp-hero-info">
          <h3>{profile.fullName || profile.username}</h3>
          <span className="pp-hero-user">@{profile.username}</span>
          <span
            style={{
              display: "inline-block",
              marginTop: 4,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: ".08em",
              textTransform: "uppercase",
              padding: "2px 8px",
              borderRadius: 999,
              background: "rgba(var(--accent-blue-rgb), 0.2)",
              color: "var(--accent-blue-strong)",
              border: "1px solid rgba(var(--accent-blue-rgb), 0.4)",
            }}
          >
            {profile.role}
          </span>
        </div>
      </div>

      <div className="pp-divider" />

      {/* Profile Information List */}
      <div className="pp-info-list">
        {infoRows.map((row) => (
          <div className="pp-info-row" key={row.label}>
            <div className="pp-info-icon">{row.icon}</div>
            <div className="pp-info-text">
              <span className="pp-info-label">{row.label}</span>
              <span className="pp-info-value" title={row.value}>
                {row.value}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Actions (Edit Profile + Logout) */}
      <div className="pp-actions-row">
        <button
          className="pp-edit-btn"
          onClick={() => {
            onClose();
            router.push("/profile/edit");
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
          Edit Profile
        </button>

        <button
          className="pp-logout-btn"
          onClick={handleLogout}
          disabled={loggingOut}
          style={{
            background: "linear-gradient(145deg, #b91c1c, #991b1b)",
            color: "#ffffff",
            border: "1px solid rgba(185, 28, 28, 0.4)",
            boxShadow: "0 4px 12px rgba(185, 28, 28, 0.25)",
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    </div>
  );
}
