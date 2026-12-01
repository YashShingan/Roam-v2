"use client";

import { motion } from "framer-motion";
import {
  Activity,
  CalendarDays,
  Compass,
  MapPin,
  Mic,
  Moon,
  Sparkles,
  Sun,
  Waves,
  Zap,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { useRoam } from "@/lib/store";
import { Button, cn } from "./ui";

const POPULAR_CITIES = [
  { name: "Pune", label: "Pune, Maharashtra" },
  { name: "Mumbai", label: "Mumbai, Maharashtra" },
  { name: "Jaipur", label: "Jaipur, Rajasthan" },
  { name: "Varanasi", label: "Varanasi, Uttar Pradesh" },
  { name: "Kochi", label: "Kochi, Kerala" },
  { name: "Bengaluru", label: "Bengaluru, Karnataka" },
  { name: "Hampi", label: "Hampi, Karnataka" },
  { name: "Shimla", label: "Shimla, Himachal Pradesh" },
  { name: "Udaipur", label: "Udaipur, Rajasthan" },
];

export function Navbar({
  currentCity,
  cityLabel,
  onOpenCity,
  onSelectCity,
  onOpenVoice,
  onOpenPlan,
  onOpenHealth,
  planStopsCount,
}: {
  currentCity: string;
  cityLabel: string;
  onOpenCity: () => void;
  onSelectCity: (city: string, label: string) => void;
  onOpenVoice: () => void;
  onOpenPlan: () => void;
  onOpenHealth: () => void;
  planStopsCount: number;
}) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  return (
    <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md no-print transition-all">
      <div className="mx-auto max-w-7xl 2xl:max-w-[1600px] px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand & City Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl clay-primary shadow-md">
                <Compass size={18} className="text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm sm:text-base font-extrabold tracking-tight text-foreground leading-none flex items-center gap-1">
                  ROAM
                  <span className="rounded-full bg-emerald-500/15 px-1 py-0.2 text-[8px] sm:text-[9px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                    OPEN
                  </span>
                </span>
                <span className="text-[9px] sm:text-[10px] text-muted-foreground font-medium hidden md:inline-block">
                  Hyperlocal Discovery
                </span>
              </div>
            </div>

            {/* Active City Pill Button */}
            <button
              onClick={onOpenCity}
              className="clay-raised-sm flex items-center gap-1.5 px-2.5 sm:px-3 h-8 text-xs font-bold text-foreground hover:clay-lift transition-all"
              aria-label={`Change city, currently ${cityLabel}`}
            >
              <MapPin size={13} className="text-primary shrink-0" />
              <span className="max-w-[90px] sm:max-w-[140px] truncate">
                {cityLabel.split(",")[0]}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
            </button>
          </div>

          {/* Right Action Icons & Direct Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={onOpenVoice}
              title="Voice Assistant (v)"
              className="clay-raised-sm flex items-center gap-1 rounded-full px-2.5 h-8 text-xs font-bold text-primary hover:bg-primary/10 transition-all border border-primary/20"
            >
              <Mic size={13} />
              <span className="hidden sm:inline">Voice</span>
            </button>

            <button
              onClick={onOpenPlan}
              title="Trip Planner"
              className="clay-primary flex items-center gap-1.5 rounded-full px-3 h-8 text-xs font-bold text-white transition-transform hover:scale-105 active:scale-95 shadow-md"
            >
              <CalendarDays size={13} />
              <span className="hidden sm:inline">Itinerary</span>
              {planStopsCount > 0 && (
                <span className="rounded-full bg-black/25 px-1.5 text-[10px] font-bold">
                  {planStopsCount}
                </span>
              )}
            </button>

            <button
              onClick={onOpenHealth}
              title="Live AI Scraper & Open Data Feeds"
              aria-label="Live Scraper"
              className="clay-raised-sm flex items-center gap-1.5 rounded-full px-2.5 h-8 text-xs font-bold text-foreground/90 hover:text-primary transition-all border border-border/50"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <Zap size={13} className="text-amber-500 shrink-0" />
              <span className="hidden md:inline">Live Scraper</span>
            </button>

            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title="Toggle dark/light mode"
              aria-label="Toggle theme"
              className="clay-raised-sm flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:text-foreground transition-all"
            >
              {mounted && theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>

        {/* Popular Cities Horizontal Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar scroll-fade pt-2 pb-0.5 border-t border-border/30 mt-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground shrink-0 mr-1">
            Popular:
          </span>
          {POPULAR_CITIES.map((c) => {
            const isSelected = currentCity.toLowerCase() === c.name.toLowerCase();
            return (
              <button
                key={c.name}
                onClick={() => onSelectCity(c.name, c.label)}
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap transition-all shrink-0",
                  isSelected
                    ? "bg-primary text-white shadow-sm"
                    : "bg-surface hover:bg-card text-foreground/80 hover:text-foreground border border-border/40"
                )}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
