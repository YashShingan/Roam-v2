"use client";

import { motion } from "framer-motion";
import {
  Compass,
  Database,
  Globe,
  MapPin,
  Mic,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import { cn } from "./ui";

const VALUES = [
  {
    icon: <Globe className="text-emerald-500" size={24} />,
    bg: "bg-emerald-500/10 dark:bg-emerald-500/20",
    title: "13 Open Data Sources",
    desc: "Overpass (OSM), Wikipedia, Wikivoyage, Reddit, Commons & GeoNames with zero API keys or vendor lock-in.",
  },
  {
    icon: <Users className="text-primary" size={24} />,
    bg: "bg-primary/10 dark:bg-primary/20",
    title: "Real Community Signal",
    desc: "Verified Reddit upvotes, quotes, and Wikipedia pageviews — never fabricated 5-star ratings.",
  },
  {
    icon: <Mic className="text-amber-500" size={24} />,
    bg: "bg-amber-500/10 dark:bg-amber-500/20",
    title: "Voice AI Trip Planner",
    desc: "Speak naturally or tap 1-click 2-opt routes with realistic walk & drive speeds and meal slotting.",
  },
  {
    icon: <Ticket className="text-sky-500" size={24} />,
    bg: "bg-sky-500/10 dark:bg-sky-500/20",
    title: "Honest Verified Pricing",
    desc: "Transparent price quotes and free entry tags. Spots without verified data honestly say 'Varies on site'.",
  },
];

const OPEN_SOURCES = [
  { name: "OpenStreetMap", tag: "POIs & Paths" },
  { name: "Wikipedia", tag: "History & Views" },
  { name: "Wikivoyage", tag: "Travel Guides" },
  { name: "Reddit", tag: "Local Tips" },
  { name: "Wikimedia Commons", tag: "Verified Photos" },
  { name: "GeoNames", tag: "Ghats & Peaks" },
  { name: "Photon", tag: "Keyless Geocoder" },
  { name: "Radio Browser", tag: "Local Waves" },
];

export function ValuesSection({ className }: { className?: string }) {
  return (
    <section className={cn("space-y-6 sm:space-y-8", className)} aria-label="Why Roam">
      {/* Top Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
          <Sparkles size={12} />
          WHAT WE SERVE
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Top Values For You <span className="text-primary">🔥</span>
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Pure hyperlocal exploration built for genuine discovery with 100% keyless, transparent tools.
        </p>
      </div>

      {/* 4 Feature Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {VALUES.map((val, idx) => (
          <motion.div
            key={val.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
            whileHover={{ y: -4 }}
            className="clay-raised p-5 flex flex-col gap-3 rounded-[24px] transition-all hover:shadow-lg"
          >
            <div
              className={cn(
                "h-12 w-12 rounded-2xl flex items-center justify-center shadow-inner",
                val.bg
              )}
            >
              {val.icon}
            </div>
            <h3 className="font-extrabold text-base text-foreground leading-snug">
              {val.title}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {val.desc}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Open Data Sources Logo/Pill Strip */}
      <div className="clay-raised-sm p-4 sm:p-5 rounded-[22px] flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6">
        <div className="flex items-center gap-2 shrink-0">
          <Database size={16} className="text-primary" />
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            Keyless Data Engine:
          </span>
        </div>
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2 text-xs">
          {OPEN_SOURCES.map((source) => (
            <span
              key={source.name}
              className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[11px] font-semibold text-foreground/80 border border-border/40 hover:border-primary/40 transition-colors"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              <span>{source.name}</span>
              <span className="text-[9px] text-muted-foreground">({source.tag})</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
