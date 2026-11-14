"use client";

import { animate, motion } from "framer-motion";
import { Compass, Flame, MapPin, ShieldCheck, Sparkles, Star } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { CityStats } from "@/lib/types";
import { cn } from "./ui";

function CountUp({ value, suffix }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const ctrl = animate(0, value, {
      duration: 1.4,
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

export function StatsStorySection({
  cityName,
  stats,
  sourcesCount = 13,
  className,
}: {
  cityName: string;
  stats?: CityStats;
  sourcesCount?: number;
  className?: string;
}) {
  const totalPlaces = stats?.total ?? 120;
  const mentions = stats?.mentionsTotal ?? 450;

  return (
    <section
      className={cn(
        "clay-raised-lg p-6 sm:p-8 lg:p-10 rounded-[32px] overflow-hidden relative",
        className
      )}
      aria-label="About Roam Discovery"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Side: Organic Arch Photo Collage */}
        <div className="lg:col-span-5 relative flex items-center justify-center">
          <div className="relative w-full max-w-sm h-72 sm:h-96">
            {/* Main Arch Photo */}
            <div className="absolute inset-0 rounded-[40px] overflow-hidden shadow-2xl border-4 border-white dark:border-card">
              <Image
                src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"
                alt="Traveler exploring scenic Indian mountains"
                fill
                sizes="(max-width: 768px) 100vw, 400px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            </div>

            {/* Overlapping Pill Photo */}
            <div className="absolute -bottom-4 -right-4 w-36 sm:w-44 h-48 sm:h-56 rounded-[32px] overflow-hidden shadow-2xl border-4 border-white dark:border-card hidden sm:block">
              <Image
                src="https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=600&q=80"
                alt="Scenic sunset heritage lookout"
                fill
                sizes="200px"
                className="object-cover"
              />
            </div>

            {/* Floating Floating Pill Highlight Badge */}
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              className="absolute -top-3 -left-3 clay-primary rounded-full px-3.5 py-1.5 text-xs font-bold text-white shadow-lg flex items-center gap-1.5"
            >
              <Sparkles size={13} />
              <span>100% Keyless Signal</span>
            </motion.div>
          </div>
        </div>

        {/* Right Side: Headline, Lore & 2x2 Stats Grid */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Compass size={13} />
              DISCOVER WITH CONFIDENCE
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-foreground leading-tight">
              We Help You Find Real Local Magic in {cityName.split(",")[0]} <span className="text-primary">👑</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              No sponsored rankings, no fake 5-star reviews, and zero paywalls. Roam aggregates real community discussions, public records, and geo-verified photographs so every step of your trip feels genuine.
            </p>
          </div>

          {/* 4 Stat Boxes (2x2 Grid) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="clay-raised-sm p-4 rounded-2xl flex flex-col gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary">
                <CountUp value={totalPlaces} suffix="+" />
              </span>
              <span className="text-xs font-bold text-foreground">Verified Places</span>
              <span className="text-[11px] text-muted-foreground">Cafes, forts, bazaars & trails</span>
            </div>

            <div className="clay-raised-sm p-4 rounded-2xl flex flex-col gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                <CountUp value={sourcesCount} suffix=" Sources" />
              </span>
              <span className="text-xs font-bold text-foreground">Open Data Feeds</span>
              <span className="text-[11px] text-muted-foreground">OSM, Wiki, Reddit, Commons</span>
            </div>

            <div className="clay-raised-sm p-4 rounded-2xl flex flex-col gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-500">
                <CountUp value={mentions} suffix="+" />
              </span>
              <span className="text-xs font-bold text-foreground">Community Mentions</span>
              <span className="text-[11px] text-muted-foreground">Real traveler quotes & signals</span>
            </div>

            <div className="clay-raised-sm p-4 rounded-2xl flex flex-col gap-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-sky-500">
                100%
              </span>
              <span className="text-xs font-bold text-foreground">Free & Keyless</span>
              <span className="text-[11px] text-muted-foreground">Zero paid APIs or ads</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
