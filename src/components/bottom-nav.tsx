"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookHeart, Camera, Sun, User, Users } from "lucide-react";

const TABS = [
  { href: "/", label: "今日", icon: Sun, match: (p: string) => p === "/" },
  { href: "/journal", label: "手帐", icon: BookHeart, match: (p: string) => p.startsWith("/journal") },
  { href: "/record/new", label: "", icon: Camera, match: () => false, center: true },
  { href: "/team", label: "小队", icon: Users, match: (p: string) => p.startsWith("/team") },
  { href: "/settings", label: "我的", icon: User, match: (p: string) => ["/settings", "/goals", "/weight", "/report"].some((x) => p.startsWith(x)) },
];

export function BottomNav() {
  const p = usePathname();
  return (
    <nav className="absolute inset-x-0 bottom-0 z-30 border-t border-line bg-white/92 backdrop-blur safe-bottom">
      <div className="flex h-16 items-center justify-around px-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          if (t.center)
            return (
              <Link key={t.href} href={t.href} aria-label="记录一餐" className="-mt-7 grid size-14 place-items-center rounded-full bg-tomato text-white shadow-[0_8px_20px_rgba(242,112,91,.4)] ring-4 ring-white active:scale-95 transition">
                <Icon className="size-6" />
              </Link>
            );
          const active = t.match(p);
          return (
            <Link key={t.href} href={t.href} className={`flex w-14 flex-col items-center gap-0.5 text-[11px] ${active ? "text-tomato" : "text-ink2"}`}>
              <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 1.8} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
