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
        <div className="hero-top-block">
          <div className="hero-label">M1 · Private Acquisition</div>
          <h1>Match Your Jet</h1>
        </div>

        <div className="hero-cta-block">
          <Link
            href="/search"
            className="btn-sharp btn-dark-active"
          >
            Start Your Search
          </Link>
          <p>Tell us your mission and find the aircraft that fits your needs.</p>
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
