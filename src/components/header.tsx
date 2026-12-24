"use client";

import { Flame, Heart, Search, Users, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/lib/cn";
import { setFireplace } from "@/lib/sound";
import { setSound, useHydrated, useMemory } from "@/lib/store";
import { Button } from "./ui/button";

const LINKS = [
  { href: "/", name: "Swipe", icon: Flame },
  { href: "/together", name: "Together", icon: Users },
  { href: "/browse", name: "Browse", icon: Search },
  { href: "/shortlist", name: "Shortlist", icon: Heart },
];

function SoundToggle() {
  const { sound } = useMemory();
  const ready = useHydrated();
  const on = ready && sound;

  // Coming back with sound on: browsers stay silent until the first click or key.
  useEffect(() => {
    if (!on) return;
    const begin = () => setFireplace(true);
    window.addEventListener("pointerdown", begin, { once: true });
    window.addEventListener("keydown", begin, { once: true });
    return () => {
      window.removeEventListener("pointerdown", begin);
      window.removeEventListener("keydown", begin);
    };
  }, [on]);

  function toggle() {
    setSound(!on);
    setFireplace(!on);
  }

  return (
    <Button look="quiet" size="icon" onClick={toggle} aria-pressed={on} aria-label="Fireplace sound" title="Fireplace sound">
      {on ? <Volume2 size={18} strokeWidth={1.5} className="text-ember" /> : <VolumeX size={18} strokeWidth={1.5} />}
    </Button>
  );
}

export function Header() {
  const path = usePathname();
  const { kept } = useMemory();
  const ready = useHydrated();
  const total = ready ? kept.length : 0;

  const links = (tab: boolean) =>
    LINKS.map(({ href, name, icon: Icon }) => {
      const here = path === href;
      return (
        <Link
          key={href}
          href={href}
          aria-current={here ? "page" : undefined}
          className={cn(
            "flex items-center font-medium transition-colors duration-150",
            tab ? "flex-1 flex-col justify-center gap-0.5 text-[12px] leading-4" : "h-9 gap-2 rounded-control px-3",
            here ? "text-cream" : "text-linen hover:text-cream",
            !tab && here && "bg-moss",
          )}
        >
          {tab && <Icon size={20} strokeWidth={1.5} className={cn(here && "text-ember")} />}
          <span>
            {name}
            {href === "/shortlist" && total > 0 && <span className="numeric ml-1.5 text-ember">{total}</span>}
          </span>
        </Link>
      );
    });

  return (
    <>
      <header className="relative z-30 mx-auto flex h-14 max-w-[1360px] items-center justify-between px-4 lg:h-[72px] lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-[20px] leading-6 font-semibold">
          <svg width="20" height="24" viewBox="0 0 20 24" aria-hidden>
            <path d="M10.6 0c.9 4.6 7.4 7.2 7.4 13.6A8 8 0 0 1 2 13.7C2 9.8 4.6 8.7 5.1 5.5c1.5.8 2.3 2 2.5 3.4C9.4 6.8 10.8 4 10.6 0Z" fill="var(--color-ember)" />
            <path d="M3 23.2 17 20.4M3 20.4l14 2.8" stroke="var(--color-linen)" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Kindling
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
          {links(false)}
          <SoundToggle />
        </nav>
        <div className="sm:hidden">
          <SoundToggle />
        </div>
      </header>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-line bg-night pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {links(true)}
      </nav>
    </>
  );
}
