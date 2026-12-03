"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster } from "sonner";
import { useApp } from "@/store/app";
import { BottomNav } from "./bottom-nav";
import { seedDatabase } from "@/db/seed";
import { useStatus } from "@/lib/status";

const NO_NAV = [/^\/team\/(join|create|leaderboard|member)/, /^\/goals\/(edit|[^/]+$)/, /^\/onboarding/, /^\/record\//, /^\/journal\/[^/]+\/(edit|export)/, /^\/buddy/];

export function AppShell({ children }: { children: React.ReactNode }) {
  const hydrated = useApp((s) => s.hydrated);
  const onboarded = useApp((s) => s.onboarded);
  const pathname = usePathname();
  const router = useRouter();
  const [dbReady, setDbReady] = useState(false);
  const status = useStatus();

  useEffect(() => {
    seedDatabase()
      .catch((e) => console.warn("seed failed", e))
      .finally(() => setDbReady(true));
  }, []);

  useEffect(() => {
    if (hydrated && !onboarded && !pathname.startsWith("/onboarding")) router.replace("/onboarding");
  }, [hydrated, onboarded, pathname, router]);

  const showNav = !NO_NAV.some((r) => r.test(pathname));
  const ready = hydrated && dbReady && (onboarded || pathname.startsWith("/onboarding"));

  return (
    <div className="min-h-dvh w-full bg-[#F3EADF] sm:py-6">
      <div
        id="phone"
        className="relative mx-auto flex h-dvh w-full max-w-[390px] flex-col overflow-x-hidden bg-cream paper-bg sm:h-[min(844px,calc(100dvh-48px))] sm:rounded-[40px] sm:shadow-[0_20px_60px_rgba(47,42,38,.18)] sm:overflow-hidden"
      >
        {status.demo && (
          <div className="pointer-events-none absolute left-1/2 z-40 -translate-x-1/2 rounded-full bg-butter/90 px-2 py-px text-[9px] font-medium text-ink" style={{ top: "calc(env(safe-area-inset-top) + 1px)" }}>
            Demo 模式
          </div>
        )}
        <main className={`flex-1 overflow-y-auto overflow-x-hidden no-scrollbar ${showNav ? "pb-[calc(84px+env(safe-area-inset-bottom))]" : ""}`}>
          {ready ? children : <Skeleton />}
        </main>
        {showNav && ready && <BottomNav />}
      </div>
      <Toaster position="top-center" toastOptions={{ style: { borderRadius: 16, background: "#fff", color: "#2F2A26", border: "1px solid #F0E7DA" } }} />
    </div>
  );
}

function Skeleton() {
  return (
    <div className="safe-top space-y-4 p-5 pt-8">
      <div className="h-6 w-32 animate-pulse rounded-full bg-line" />
      <div className="h-24 animate-pulse rounded-3xl bg-white/70" />
      <div className="h-40 animate-pulse rounded-3xl bg-white/70" />
      <div className="h-40 animate-pulse rounded-3xl bg-white/70" />
    </div>
  );
}
