"use client";

import { useRouter } from "next/navigation";
import AppShell from "../../components/AppShell";
import Wizard from "../../components/Wizard";

export default function SearchPage() {
  const router = useRouter();

  return (
    <AppShell showHeader={false}>
      {({ openAssetPageFromSf, openCompareModal }) => (
        <section className="engine-section" id="workspace">
          <div className="engine-shell">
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
