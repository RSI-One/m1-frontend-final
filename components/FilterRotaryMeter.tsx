"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playDetentClick } from "../lib/sound";

interface FilterRotaryMeterProps {
  label: string;
  value: number;
  min: number;
  max: number;
  displayValue: string;
  minLabel: string;
  maxLabel: string;
  onChange: (nextValue: number) => void;
}

const VIEW_W = 216;
const VIEW_H = 172;
const CX = 108;
const CY = 92;
const RADIUS = 68;
const START_DEG = 135;
const SWEEP_DEG = 270;

function polar(angleDeg: number, r: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: CX + Math.cos(rad) * r,
    y: CY + Math.sin(rad) * r,
  };
}

function describeSweepArc(startDeg: number, spanDeg: number, r: number): string {
  const safeSpan = Math.max(0.5, Math.min(359.5, spanDeg));
  const start = polar(startDeg, r);
  const end = polar(startDeg + safeSpan, r);
  const largeArc = safeSpan > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export default function FilterRotaryMeter({
  label,
  value,
  min,
  max,
  displayValue,
  minLabel,
  maxLabel,
  onChange,
}: FilterRotaryMeterProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const lastValRef = useRef(value);

  useEffect(() => {
    lastValRef.current = value;
  }, [value]);

  const span = Math.max(1, max - min);
  const clampedValue = Math.max(min, Math.min(max, value));
  const ratio = (clampedValue - min) / span;
  const activeSpan = ratio * SWEEP_DEG;
  const knobAngle = START_DEG + activeSpan;

  const commitValue = useCallback(
    (nextVal: number) => {
      const clamped = Math.max(min, Math.min(max, Math.round(nextVal)));
      if (clamped !== lastValRef.current) {
        lastValRef.current = clamped;
        playDetentClick("verified");
        onChange(clamped);
      }
    },
    [min, max, onChange],
  );

  const valueFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current;
      if (!svg) return clampedValue;
      const rect = svg.getBoundingClientRect();
      const x = ((clientX - rect.left) * VIEW_W) / rect.width;
      const y = ((clientY - rect.top) * VIEW_H) / rect.height;

      let deg = (Math.atan2(y - CY, x - CX) * 180) / Math.PI;
      if (deg < 0) deg += 360;

      let rel = deg - START_DEG;
      if (rel < 0) rel += 360;

      if (rel > SWEEP_DEG) {
        // Bottom 90° dead-zone splits cleanly to min or max
        rel = rel >= 315 ? 0 : SWEEP_DEG;
      }

      const nextRatio = Math.max(0, Math.min(1, rel / SWEEP_DEG));
      return min + nextRatio * span;
    },
    [clampedValue, min, span],
  );

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    commitValue(valueFromPointer(e.clientX, e.clientY));
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    commitValue(valueFromPointer(e.clientX, e.clientY));
  };

  const endDrag = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const step = Math.max(1, Math.round(span / 25));
    const delta = e.deltaY < 0 || e.deltaX > 0 ? step : -step;
    commitValue(clampedValue + delta);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? Math.max(1, Math.round(span / 10)) : 1;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      commitValue(clampedValue + step);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      commitValue(clampedValue - step);
    }
  };

  const tickCount = 18;
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
    const tickRatio = i / tickCount;
    const deg = START_DEG + tickRatio * SWEEP_DEG;
    const isMajor = i % 3 === 0;
    const isLit = tickRatio <= ratio + 0.001;
    const p1 = polar(deg, RADIUS - (isMajor ? 11 : 7));
    const p2 = polar(deg, RADIUS - 2);
    return { p1, p2, isMajor, isLit };
  });

  const knobPos = polar(knobAngle, RADIUS);
  const minPos = polar(START_DEG, RADIUS + 15);
  const maxPos = polar(START_DEG + SWEEP_DEG, RADIUS + 15);

  return (
    <div
      className={`filter-meter-wrap ${dragging ? "is-dragging" : ""}`}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clampedValue}
      aria-valuetext={displayValue}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
    >
      <svg
        ref={svgRef}
        className="filter-meter-svg"
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {/* Subtle outer dial bezel */}
        <circle
          cx={CX}
          cy={CY}
          r={RADIUS + 8}
          className="filter-meter-bezel"
          strokeWidth={1.2}
        />

        {/* Background arc track */}
        <path
          d={describeSweepArc(START_DEG, SWEEP_DEG, RADIUS)}
          fill="none"
          className="filter-meter-track"
          strokeWidth={6}
          strokeLinecap="round"
        />

        {/* Radial gauge ticks */}
        {ticks.map((t, idx) => (
          <line
            key={idx}
            x1={t.p1.x}
            y1={t.p1.y}
            x2={t.p2.x}
            y2={t.p2.y}
            className={t.isLit ? "filter-meter-tick active" : "filter-meter-tick"}
            strokeWidth={t.isMajor ? 1.8 : 1.1}
            strokeLinecap="round"
          />
        ))}

        {/* Active filled progress arc */}
        {ratio > 0.005 && (
          <path
            d={describeSweepArc(START_DEG, activeSpan, RADIUS)}
            fill="none"
            className="filter-meter-fill"
            strokeWidth={6}
            strokeLinecap="round"
          />
        )}

        {/* Inner round gauge hub */}
        <circle
          cx={CX}
          cy={CY}
          r={38}
          className="filter-meter-hub"
          strokeWidth={1.5}
        />

        {/* Value & filter title centered inside the meter */}
        <text
          x={CX}
          y={CY + 4}
          textAnchor="middle"
          className="filter-meter-val"
        >
          {displayValue}
        </text>
        <text
          x={CX}
          y={CY + 19}
          textAnchor="middle"
          className="filter-meter-sub"
        >
          {label}
        </text>

        {/* Min / Max labels tucked cleanly at arc endpoints */}
        <text
          x={minPos.x - 4}
          y={minPos.y + 4}
          textAnchor="end"
          className="filter-meter-bound"
        >
          {minLabel}
        </text>
        <text
          x={maxPos.x + 4}
          y={maxPos.y + 4}
          textAnchor="start"
          className="filter-meter-bound"
        >
          {maxLabel}
        </text>

        {/* Draggable knob on circular rim */}
        <g transform={`translate(${knobPos.x}, ${knobPos.y})`}>
          <circle r={9.5} className="filter-meter-knob-outer" strokeWidth={2} />
          <circle r={3.5} className="filter-meter-knob-core" />
        </g>
      </svg>
    </div>
  );
}
