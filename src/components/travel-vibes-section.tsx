"use client";

import { motion } from "framer-motion";
import {
  Compass,
  Flame,
  Landmark,
  MapPin,
  Mic,
  MoonStar,
  Mountain,
  Sparkles,
  Store,
  Trees,
  UtensilsCrossed,
  Waves,
  Zap,
} from "lucide-react";
import { useState } from "react";
import type { Category } from "@/lib/types";
import { Button, cn } from "./ui";

interface TravelVibesSectionProps {
  cityName: string;
  onSelectCategory?: (category: Category) => void;
  onOpenPlanner?: (days: number) => void;
  onOpenVoice?: () => void;
  onOpenMap?: () => void;
  className?: string;
}

interface VibeCard {
  id: Category;
  title: string;
  subtitle: string;
  emoji: string;
  icon: React.ReactNode;
  tags: string[];
  gradient: string;
  badge: string;
}

const VIBES: VibeCard[] = [
  {
    id: "nature",
    title: "Golden Hour & Scenic Views",
    subtitle: "High vantage cliffs, serene lake reflections & sunset viewpoints",
    emoji: "🌅",
    icon: <Trees size={20} className="text-emerald-500" />,
    tags: ["Sunset spots", "Lake shores", "Viewpoints"],
    gradient: "from-emerald-500/15 via-teal-500/5 to-transparent",
    badge: "Most Peaceful",
  },
  {
    id: "food",
    title: "Heritage Chai & Food Trails",
    subtitle: "Historic cafes, secret street food alleys & authentic regional feasts",
    emoji: "☕",
    icon: <UtensilsCrossed size={20} className="text-amber-500" />,
    tags: ["Irani chai", "Street eats", "Local thalis"],
    gradient: "from-amber-500/15 via-orange-500/5 to-transparent",
    badge: "Foodie Loved",
  },
  {
    id: "adventure",
    title: "Wild Treks & Outdoor Escapes",
    subtitle: "Rugged fort ascents, waterfall trails & rock bouldering expeditions",
    emoji: "🥾",
    icon: <Mountain size={20} className="text-rose-500" />,
    tags: ["Fort trails", "Waterfalls", "Rock climbing"],
    gradient: "from-rose-500/15 via-red-500/5 to-transparent",
    badge: "High Energy",
  },
  {
    id: "culture",
    title: "Royal Heritage & Timeless Architecture",
    subtitle: "Ancient stone temple carvings, historic palaces & grand monuments",
    emoji: "🏯",
    icon: <Landmark size={20} className="text-purple-500" />,
    tags: ["Ancient temples", "Palaces", "Archaeology"],
    gradient: "from-purple-500/15 via-indigo-500/5 to-transparent",
    badge: "Historical",
  },
  {
    id: "market",
    title: "Bazaars & Artisan Souvenirs",
    subtitle: "Vibrant alleys with handcrafted textiles, brass work & local spices",
    emoji: "🧺",
    icon: <Store size={20} className="text-cyan-500" />,
    tags: ["Handicrafts", "Local spices", "Street markets"],
    gradient: "from-cyan-500/15 via-blue-500/5 to-transparent",
    badge: "Shopping",
  },
  {
    id: "nightlife",
    title: "Twilight Strolls & Late Bites",
    subtitle: "Illuminated ghats, rooftop lounges & vibrant twilight spots",
    emoji: "🌙",
    icon: <MoonStar size={20} className="text-indigo-500" />,
    tags: ["Night promenades", "Rooftops", "Late bites"],
    gradient: "from-indigo-500/15 via-violet-500/5 to-transparent",
    badge: "Evening Vibe",
  },
];

export function TravelVibesSection({
  cityName,
  onSelectCategory,
  onOpenPlanner,
  onOpenVoice,
  onOpenMap,
  className,
}: TravelVibesSectionProps) {
  const [selectedDays, setSelectedDays] = useState(2);
  const cleanCity = cityName.split(",")[0].trim() || "the City";

  const handleVibeClick = (category: Category) => {
    onSelectCategory?.(category);
    // Smooth scroll up to discovery controls
    const el = document.querySelector('[role="tablist"]');
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <section className={cn("space-y-8 sm:space-y-10", className)} aria-label="Explore by Travel Mood">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1 text-xs font-bold text-primary">
          <Sparkles size={13} />
          <span>CURATED ESCAPES</span>
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Explore {cleanCity} by Travel Mood <span className="text-primary">✨</span>
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Tailored discovery capsules matching your pace, passion, and personal travel style.
        </p>
      </div>

      {/* 6 Curated Travel Moods Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {VIBES.map((vibe, idx) => (
          <motion.div
            key={vibe.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: idx * 0.06 }}
            whileHover={{ y: -4 }}
            onClick={() => handleVibeClick(vibe.id)}
            className={cn(
              "clay-raised group relative p-5 sm:p-6 rounded-[26px] cursor-pointer flex flex-col justify-between overflow-hidden border border-border/50 hover:border-primary/40 transition-all hover:shadow-lg bg-gradient-to-br",
              vibe.gradient
            )}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div className="h-11 w-11 rounded-2xl bg-card/80 backdrop-blur-md shadow-sm border border-border/40 flex items-center justify-center text-xl">
                  {vibe.emoji}
                </div>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-surface/80 text-muted-foreground border border-border/40">
                  {vibe.badge}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors mb-1.5">
                {vibe.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                {vibe.subtitle}
              </p>
            </div>

            <div className="mt-4 pt-3.5 border-t border-border/30 flex items-center justify-between">
              <div className="flex flex-wrap gap-1.5">
                {vibe.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[11px] font-medium text-foreground/75 bg-card/60 px-2 py-0.5 rounded-lg border border-border/30"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <span className="text-xs font-bold text-primary group-hover:translate-x-1 transition-transform inline-flex items-center gap-1 shrink-0 ml-2">
                <span>View</span>
                <span>→</span>
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Interactive Trip Planner Assistant Capsule Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        className="clay-raised-sm bg-gradient-to-r from-card via-surface/60 to-card rounded-[28px] p-6 sm:p-8 border border-border/50 relative overflow-hidden shadow-sm"
      >
        <div className="flex flex-col xl:flex-row items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 text-center xl:text-left max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Flame size={14} />
              <span>SMART TRIP BUILDER</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
              Ready to create your perfect {cleanCity} itinerary?
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Generate an optimized multi-day route with realistic transit times, distributed meal breaks, and zero place repetition.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-3 w-full xl:w-auto shrink-0">
            {/* Days Selector Pill */}
            <div className="clay-raised-sm flex items-center gap-1 p-1 rounded-full bg-surface/80 border border-border/40 shrink-0">
              {[1, 2, 3, 4].map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDays(d)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all",
                    selectedDays === d
                      ? "clay-primary clay-primary-pressed shadow-sm text-white"
                      : "text-muted-foreground hover:text-foreground hover:bg-card/40"
                  )}
                >
                  {d} {d === 1 ? "Day" : "Days"}
                </button>
              ))}
            </div>

            {/* Main Action Button */}
            {onOpenPlanner && (
              <Button
                variant="primary"
                size="md"
                onClick={() => onOpenPlanner(selectedDays)}
                className="h-11 px-5 text-xs sm:text-sm font-bold shadow-md shrink-0 whitespace-nowrap"
              >
                <Sparkles size={16} className="shrink-0" />
                <span>Build {selectedDays}-Day Plan</span>
              </Button>
            )}

            {/* Voice Walkthrough Trigger */}
            {onOpenVoice && (
              <button
                onClick={onOpenVoice}
                className="clay-raised-sm h-11 px-4 rounded-2xl flex items-center gap-2 text-xs font-bold text-foreground hover:text-primary transition-all border border-border/40 shrink-0 whitespace-nowrap"
                title="Listen to Voice AI travel recommendations"
              >
                <Mic size={15} className="text-primary shrink-0" />
                <span>Voice AI</span>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
