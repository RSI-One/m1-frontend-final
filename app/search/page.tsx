"use client";

import { useRouter } from "next/navigation";
import AppShell from "../../components/AppShell";
import Wizard from "../../components/Wizard";

export default function SearchPage() {
  const router = useRouter();

  return (
    <AppShell>
      {({ openAssetPageFromSf, openCompareModal }) => (
        <section className="engine-section wiz-showroom-stage" id="workspace">
          {/* Architectural outer-gutter wireframe lines inspired by The Jet Business */}
          <svg
            className="wiz-gutter-wireframes"
            viewBox="0 0 1600 900"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <g stroke="currentColor" strokeWidth="1" fill="none" opacity="0.22">
              <line x1="0" y1="80" x2="210" y2="900" />
              <line x1="75" y1="0" x2="0" y2="520" />
              <line x1="0" y1="360" x2="260" y2="120" />
              <line x1="1600" y1="110" x2="1380" y2="900" />
              <line x1="1510" y1="0" x2="1600" y2="490" />
              <line x1="1600" y1="410" x2="1340" y2="150" />
            </g>
          </svg>
          <div className="engine-shell wiz-showroom-shell">
            <Wizard
              onBack={() => router.push("/")}
              onOpenAsset={openAssetPageFromSf}
              onOpenCompare={openCompareModal}
            />
          </div>
        </section>
      )}
    </AppShell>
  );
}
