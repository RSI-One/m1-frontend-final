"use client";

import { useRef, useState } from "react";

export default function CarouselRow({
  title,
  count,
  children,
  small = false,
  headClassName = "assets-header",
  headingTag = "h3",
}: {
  title?: string;
  count?: number;
  children: React.ReactNode;
  small?: boolean;
  headClassName?: string;
  headingTag?: "h2" | "h3";
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [showLeft, setShowLeft] = useState(false);

  const scroll = (dir: number) => {
    if (!rowRef.current) return;
    const distance = Math.max(rowRef.current.clientWidth * 0.78, 240);
    rowRef.current.scrollBy({ left: dir * distance, behavior: "smooth" });
  };

  return (
    <div className="carousel-block">
      <div className={headClassName}>
        {title && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {headingTag === "h2" ? <h2>{title}</h2> : <h3>{title}</h3>}
            {typeof count === "number" && (
              <span
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  fontFamily: "'IBM Plex Mono', monospace",
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: "var(--panel-2)",
                  border: "1px solid var(--hairline)",
                  color: "var(--text-dim)",
                }}
              >
                {count}
              </span>
            )}
          </div>
        )}
        <div className={`carousel-nav ${small ? "carousel-nav-sm" : ""}`}>
          <button
            type="button"
            className={`nav-arrow ${small ? "nav-arrow-sm" : ""} ${showLeft ? "" : "hidden"}`}
            aria-label="Scroll listings left"
            disabled={!showLeft}
            onClick={() => scroll(-1)}
          >
            ←
          </button>
          <button
            type="button"
            className={`nav-arrow ${small ? "nav-arrow-sm" : ""}`}
            aria-label="Scroll listings right"
            onClick={() => scroll(1)}
          >
            →
          </button>
        </div>
      </div>
      <div
        className="asset-row"
        ref={rowRef}
        onScroll={() => setShowLeft(Boolean(rowRef.current && rowRef.current.scrollLeft > 4))}
      >
        {children}
      </div>
    </div>
  );
}
