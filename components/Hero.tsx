"use client";

import { motion } from "framer-motion";
import Link from "next/link";

export default function Hero() {
  return (
    <motion.div
      className="engine-hero"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="hero-text">
        <div className="hero-label">M1 · Private Acquisition</div>
        <h1>E-Acquisition Engine</h1>
        <p>Find the perfect aircraft for your mission.</p>
        <Link
          href="/search"
          className="btn-sharp btn-dark-active"
        >
          Start Your Search
        </Link>
        <div className="hero-dots">
          <span className="hero-dot active" />
          <span className="hero-dot" />
          <span className="hero-dot" />
          <span className="hero-dot" />
        </div>
      </div>
      <div className="hero-img">
        <img
          src="/images/hero.png"
          alt="Private Jet"
          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
        />
      </div>
    </motion.div>
  );
}
