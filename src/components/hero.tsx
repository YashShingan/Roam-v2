"use client";

import { animate, motion } from "framer-motion";
import {
  Calendar,
  CloudSun,
  Compass,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  Sunrise,
  TrendingUp,
  Wallet,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { CityStats } from "@/lib/types";
import { translate, type DictKey } from "@/lib/i18n";
import { useRoam } from "@/lib/store";
import { Skeleton } from "./ui";

function CountUp({ value, suffix }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const ctrl = animate(0, value, {
      duration: 1.2,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => ctrl.stop();
  }, [value]);
  return (
    <span>
      {Intl.NumberFormat("en", { notation: "compact" }).format(display)}
      {suffix}
    </span>
  );
}

export interface WeatherLite {
  tempC: number;
  label: string;
  emoji: string;
  sunset: string;
  sunrise: string;
  goldenHour: boolean;
}

export function Hero({
  cityLabel,
  stats,
  weather,
  sourcesOk,
  sourcesTotal,
  onOpenCity,
  onQuickSearch,
  onOpenPlanner,
}: {
  cityLabel: string;
  stats?: CityStats;
  weather?: WeatherLite;
  sourcesOk: number;
  sourcesTotal: number;
  onOpenCity: () => void;
  onQuickSearch?: (query: string) => void;
  onOpenPlanner?: (days?: number) => void;
}) {
  const [selectedDays, setSelectedDays] = useState<number>(1);
  const lang = useRoam((s) => s.lang);
  const t = (k: DictKey) => translate(lang, k);
  const hour = new Date().getHours();
  const greetingKey: DictKey =
    hour < 5
      ? "hero.greeting.night"
      : hour < 12
        ? "hero.greeting.morning"
        : hour < 17
          ? "hero.greeting.afternoon"
          : hour < 22
            ? "hero.greeting.evening"
            : "hero.greeting.night";

  const cityNameOnly = cityLabel.split(",")[0];

  return (
    <header className="relative overflow-hidden px-4 pt-6 pb-6 sm:px-6 lg:px-8 sm:pt-8 sm:pb-8">
      {/* Decorative ambient glowing orbs */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="animate-blob absolute -top-16 -left-12 h-72 w-72 rounded-full bg-primary/15 blur-3xl" />
        <div className="animate-blob absolute top-12 right-0 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl [animation-delay:-5s]" />
        <div className="animate-blob absolute bottom-0 left-1/3 h-52 w-52 rounded-full bg-emerald-500/10 blur-3xl [animation-delay:-3s]" />
      </div>

      <div className="relative mx-auto max-w-7xl 2xl:max-w-[1600px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Typography, Tag Badge, Search Capsule */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="space-y-3"
            >
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary border border-primary/20">
                <Sparkles size={13} />
                <span>The journey you deserve is closer than you think ☀️</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15] text-balance">
                Life is short and the world is{" "}
                <span className="text-primary underline decoration-primary/40 underline-offset-4">
                  Wide! 🌴
                </span>
              </h1>

              <p className="text-sm sm:text-base text-muted-foreground max-w-xl leading-relaxed">
                Discover authentic hidden gems, cafes, ancient forts & local bazaars in{" "}
                <button
                  onClick={onOpenCity}
                  className="font-bold text-foreground underline decoration-primary/60 hover:text-primary transition-colors cursor-pointer"
                >
                  {cityNameOnly}
                </button>{" "}
                powered entirely by 13 keyless open-data sources.
              </p>
            </motion.div>

            {/* Interactive Search & Plan Capsule Widget (Inspired by Reference UI) */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="clay-raised p-2 sm:p-2.5 rounded-[26px] max-w-xl shadow-lg border border-border/40"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                {/* Segment 1: Location */}
                <button
                  onClick={onOpenCity}
                  className="clay-raised-sm flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-left hover:clay-lift transition-all"
                >
                  <MapPin size={16} className="text-primary shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Destination
                    </span>
                    <span className="block text-xs sm:text-sm font-bold text-foreground truncate">
                      {cityNameOnly}
                    </span>
                  </div>
                </button>

                {/* Segment 2: Multi-day Duration Selector */}
                <div className="clay-raised-sm flex items-center gap-2 px-3 py-2 rounded-2xl text-left">
                  <Calendar size={16} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Duration
                    </span>
                    <select
                      value={selectedDays}
                      onChange={(e) => setSelectedDays(Number(e.target.value))}
                      aria-label="Trip duration in days"
                      className="w-full bg-transparent text-xs sm:text-sm font-bold text-foreground outline-none cursor-pointer"
                    >
                      <option value={1} className="bg-card text-foreground">1 Day Trip</option>
                      <option value={2} className="bg-card text-foreground">2 Days (Weekend)</option>
                      <option value={3} className="bg-card text-foreground">3 Days (Deep Dive)</option>
                      <option value={4} className="bg-card text-foreground">4 Days (Holiday)</option>
                      <option value={5} className="bg-card text-foreground">5 Days (Explorer)</option>
                      <option value={6} className="bg-card text-foreground">6 Days (Grand Tour)</option>
                      <option value={7} className="bg-card text-foreground">7 Days (Full Week)</option>
                    </select>
                  </div>
                </div>

                {/* Segment 3: Action Button */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onOpenPlanner?.(selectedDays)}
                    className="clay-primary w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white shadow-md transition-transform hover:scale-[1.02] active:scale-95"
                  >
                    <Search size={15} />
                    <span>{selectedDays === 1 ? "Plan 1-Day" : `Plan ${selectedDays}-Days`}</span>
                  </button>
                </div>
              </div>
            </motion.div>

            {/* Telemetry Pills Strip */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14 }}
              className="flex items-center gap-2 sm:gap-2.5 overflow-x-auto hide-scrollbar scroll-fade pb-1"
            >
              <WeatherChip data={weather} />
              <StatPill
                icon={<Sparkles size={14} className="text-primary" />}
                value={stats ? <CountUp value={stats.total} /> : "…"}
                label={t("hero.stats.places")}
              />
              <StatPill
                icon={<CloudSun size={14} className="text-accent" />}
                value={sourcesTotal > 0 ? <CountUp value={sourcesOk} suffix={`/${sourcesTotal}`} /> : "…"}
                label={t("hero.stats.sources")}
              />
              <StatPill
                icon={<TrendingUp size={14} className="text-gold" />}
                value={stats ? <CountUp value={stats.mentionsTotal} /> : "…"}
                label={t("hero.stats.mentions")}
              />
            </motion.div>
          </div>

          {/* Right Column: Organic Arch Photo Collage with Flight Trail */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <div className="relative w-full max-w-sm h-72 sm:h-96">
              {/* Dotted Flight Path Line SVG */}
              <svg
                aria-hidden
                className="absolute -top-6 -left-6 w-full h-full pointer-events-none z-0 opacity-40"
                viewBox="0 0 300 300"
                fill="none"
              >
                <path
                  d="M20,180 C80,80 180,40 280,100 C340,140 260,260 140,240"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                  className="text-primary"
                />
              </svg>

              {/* Main Organic Arch Photo */}
              <div className="absolute inset-0 rounded-[44px] overflow-hidden shadow-2xl border-4 border-white dark:border-card z-10">
                <Image
                  src="https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80"
                  alt={`Scenic view in ${cityNameOnly}`}
                  fill
                  priority
                  sizes="(max-width: 768px) 100vw, 400px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    🌿 Featured Gem
                  </span>
                  <p className="font-extrabold text-sm sm:text-base leading-snug">
                    {cityNameOnly} Heritage & Sunset Ridge
                  </p>
                </div>
              </div>

              {/* Overlapping Capsule Window */}
              <div className="absolute -bottom-4 -left-4 w-32 sm:w-40 h-44 sm:h-52 rounded-[32px] overflow-hidden shadow-2xl border-4 border-white dark:border-card z-20 hidden sm:block">
                <Image
                  src="https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=500&q=80"
                  alt="Heritage palace archway"
                  fill
                  sizes="180px"
                  className="object-cover"
                />
              </div>

              {/* Floating Pulse Badge */}
              <div className="absolute -top-3 -right-3 z-30 clay-raised-sm rounded-full bg-card/90 backdrop-blur-md px-3 py-1.5 text-xs font-bold shadow-lg border border-border flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function StatPill({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="clay-raised-sm flex items-center gap-2 sm:gap-2.5 px-3 sm:px-4 h-10 sm:h-11 shrink-0 rounded-2xl">
      {icon}
      <span className="text-base font-bold leading-none">{value}</span>
      <span className="text-[11px] text-muted-foreground leading-tight">{label}</span>
    </div>
  );
}

export function WeatherChip({ data }: { data?: WeatherLite }) {
  if (!data) {
    return (
      <div className="clay-raised-sm flex items-center gap-2 px-4 h-11 rounded-2xl">
        <Skeleton className="h-4 w-36" />
      </div>
    );
  }
  return (
    <div
      className="clay-raised-sm flex items-center gap-2 sm:gap-2.5 px-3 sm:px-4 h-10 sm:h-11 text-[13px] sm:text-sm shrink-0 rounded-2xl"
      title={`${data.label} · sunrise ${data.sunrise} · sunset ${data.sunset}`}
    >
      <span className="text-base" aria-hidden>
        {data.emoji}
      </span>
      <span className="font-bold">{data.tempC}°C</span>
      <span className="text-muted-foreground hidden sm:inline">{data.label}</span>
      <span className="flex items-center gap-1 text-muted-foreground border-l border-border pl-2.5">
        <Sunrise size={13} className="text-gold" />
        {data.sunset}
      </span>
      {data.goldenHour && (
        <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold text-gold">golden hour</span>
      )}
    </div>
  );
}
