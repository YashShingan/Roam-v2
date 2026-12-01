"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Globe,
  Heart,
  Layers,
  Map as MapIcon,
  MapPin,
  Mountain,
  Plus,
  Radio,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useState, useMemo } from "react";
import type { Category, Experience, TripPlan } from "@/lib/types";
import { CATEGORY_EMOJI, CATEGORY_LABEL } from "@/lib/catalog";
import { openNowFromHours } from "@/lib/pipeline";
import { resolvePlaceImage } from "@/lib/place-images";
import { cn } from "./ui";

const MiniMapView = dynamic(() => import("./map").then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-44 w-full rounded-2xl" />,
});

interface WeatherLite {
  tempC: number;
  label: string;
  emoji: string;
  sunset: string;
  sunrise: string;
  goldenHour: boolean;
}

interface DesktopCompanionProps {
  city: string;
  cityLabel: string;
  places: Experience[];
  savedIds: string[];
  weather?: WeatherLite;
  plan?: TripPlan | null;
  cityCenter?: { lat: number; lon: number };
  activeCategory?: Category | null;
  onOpenPlace: (p: Experience) => void;
  onOpenPlan: () => void;
  onOpenMap: () => void;
  onSelectCategory: (cat: Category | null) => void;
  onQuickPlan: (days: number) => void;
  onToggleSave: (id: string) => void;
}

const VIBE_SHORTCUTS: { label: string; cat: Category; emoji: string }[] = [
  { label: "Heritage & Forts", cat: "culture", emoji: "🏰" },
  { label: "Iconic Cafes & Chai", cat: "food", emoji: "☕" },
  { label: "Scenic Hills & Lakes", cat: "nature", emoji: "🌄" },
  { label: "Hidden Gems", cat: "hidden_gem", emoji: "💎" },
  { label: "Bazaars & Markets", cat: "market", emoji: "🛍️" },
  { label: "Adventures & Treks", cat: "adventure", emoji: "🧗" },
];

export function DesktopCompanion({
  city,
  cityLabel,
  places,
  savedIds,
  weather,
  plan,
  cityCenter,
  activeCategory,
  onOpenPlace,
  onOpenPlan,
  onOpenMap,
  onSelectCategory,
  onQuickPlan,
  onToggleSave,
}: DesktopCompanionProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showMiniMap, setShowMiniMap] = useState(true);

  // Filter saved places
  const savedPlaces = useMemo(() => {
    if (!savedIds.length || !places.length) return [];
    return savedIds
      .map((id) => places.find((p) => p.id === id))
      .filter((p): p is Experience => Boolean(p));
  }, [savedIds, places]);

  // Live count of open spots
  const openCount = useMemo(() => {
    return places.filter((p) => {
      const isOpen = openNowFromHours(p.openingHoursRaw);
      return isOpen === true;
    }).length;
  }, [places]);

  const cityNameOnly = cityLabel.split(",")[0] || city;

  // Safe city center coords
  const mapCenter = useMemo(() => {
    if (cityCenter && Number.isFinite(cityCenter.lat) && Number.isFinite(cityCenter.lon)) {
      return cityCenter;
    }
    const firstWithCoords = places.find((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
    if (firstWithCoords && firstWithCoords.lat && firstWithCoords.lon) {
      return { lat: firstWithCoords.lat, lon: firstWithCoords.lon };
    }
    return { lat: 18.5204, lon: 73.8567 }; // Pune default
  }, [cityCenter, places]);

  return (
    <aside
      aria-label="Travel companion cockpit"
      className={cn(
        "hidden lg:block shrink-0 self-stretch relative transition-all duration-300 ease-in-out select-none",
        isCollapsed ? "w-14" : "w-80 xl:w-88 2xl:w-[360px]"
      )}
    >
      {/* Sticky Top-28 Container following page scroll with comfortable clearance */}
      <div className="sticky top-28 flex flex-col gap-3 max-h-[calc(100vh-7.5rem)] overflow-y-auto hide-scrollbar pr-1 pb-4">
        {/* Collapsed Vertical Dock */}
        {isCollapsed ? (
          <div className="clay-raised flex flex-col items-center py-4 px-1.5 gap-4 rounded-3xl">
            <button
              onClick={() => setIsCollapsed(false)}
              className="clay-raised-sm p-2 rounded-2xl hover:text-primary transition-colors text-muted-foreground"
              title="Expand Travel Cockpit"
              aria-label="Expand Travel Cockpit"
            >
              <ChevronLeft size={16} />
            </button>

            {weather && (
              <div className="flex flex-col items-center gap-0.5 text-center" title={`${weather.tempC}°C - ${weather.label}`}>
                <span className="text-lg">{weather.emoji}</span>
                <span className="text-[11px] font-bold text-foreground">{weather.tempC}°</span>
              </div>
            )}

            <button
              onClick={onOpenPlan}
              className="clay-primary p-2.5 rounded-2xl text-white shadow-md hover:scale-105 transition-transform"
              title="Open Trip Planner"
              aria-label="Open Trip Planner"
            >
              <CalendarDays size={16} />
            </button>

            <button
              onClick={onOpenMap}
              className="clay-raised-sm p-2 rounded-2xl text-primary hover:scale-105 transition-transform"
              title="Open Map View"
              aria-label="Open Map View"
            >
              <MapIcon size={16} />
            </button>

            {savedIds.length > 0 && (
              <div className="relative" title={`${savedIds.length} Saved Places`}>
                <div className="clay-raised-sm p-2 rounded-2xl text-rose-500">
                  <Heart size={16} className="fill-rose-500" />
                </div>
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-white">
                  {savedIds.length}
                </span>
              </div>
            )}
          </div>
        ) : (
          /* Expanded Full Sticky Travel Cockpit */
          <div className="clay-raised flex flex-col rounded-[26px] p-4 gap-3.5 overflow-hidden border border-border/40 shadow-xl bg-card/95 backdrop-blur-md">
            {/* Header: City Pulse & Collapse Trigger */}
            <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl clay-primary text-white shadow-sm">
                  <Sparkles size={15} />
                </div>
                <div>
                  <h2 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    City Cockpit
                  </h2>
                  <p className="text-sm font-extrabold text-foreground truncate max-w-[170px]">
                    {cityNameOnly} Pulse
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsCollapsed(true)}
                className="clay-raised-sm p-1.5 rounded-xl hover:text-primary transition-colors text-muted-foreground"
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <ChevronRight size={15} />
              </button>
            </div>

            {/* Interactive Live Mini-Map Radar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-foreground">
                <span className="flex items-center gap-1.5">
                  <MapPin size={13} className="text-primary" />
                  <span>Live Map Radar ({places.length} spots)</span>
                </span>
                <button
                  onClick={() => setShowMiniMap((v) => !v)}
                  className="text-[11px] text-muted-foreground hover:text-primary transition-colors"
                >
                  {showMiniMap ? "Hide" : "Show"}
                </button>
              </div>

              {showMiniMap && (
                <div className="relative h-44 w-full rounded-2xl overflow-hidden border border-border/50 shadow-inner bg-surface">
                  <MiniMapView
                    places={places.slice(0, 30)}
                    center={mapCenter}
                    selectedId={null}
                    onSelect={onOpenPlace}
                    planStops={plan?.days.flatMap((d) => d.stops) ?? []}
                    startAnchor={plan?.startAnchor ?? null}
                    fitRouteBounds={false}
                    compact={true}
                    savedIds={savedIds}
                    height="176px"
                  />
                  <button
                    onClick={onOpenMap}
                    className="absolute bottom-2 right-2 clay-raised-sm bg-card/90 backdrop-blur-md px-2.5 py-1 rounded-xl text-[10px] font-bold text-foreground hover:text-primary shadow flex items-center gap-1"
                  >
                    <Globe size={11} />
                    <span>Expand Full Map</span>
                  </button>
                </div>
              )}
            </div>

            {/* Live Atmosphere & Timing Card */}
            <div className="clay-raised-sm rounded-2xl p-3 space-y-2 bg-surface/60">
              <div className="flex items-center justify-between">
                {weather ? (
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{weather.emoji}</span>
                    <div>
                      <div className="text-sm font-extrabold text-foreground leading-none">
                        {weather.tempC}°C
                      </div>
                      <div className="text-[11px] font-medium text-muted-foreground capitalize">
                        {weather.label}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <Sun size={14} className="text-amber-500 animate-spin" />
                    <span>Live Weather Syncing</span>
                  </div>
                )}

                {weather?.goldenHour ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400 border border-amber-500/25">
                    <Sunset size={11} /> Golden Hour!
                  </span>
                ) : weather?.sunset ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    <Sunset size={11} /> Sunset {weather.sunset}
                  </span>
                ) : null}
              </div>

              <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-border/30 text-muted-foreground">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <strong className="text-foreground">{openCount}</strong> places open now
                </span>
                <span className="text-[10px] opacity-75">13 Keyless Feeds</span>
              </div>
            </div>

            {/* Active Plan or Quick Generator */}
            {plan ? (
              <div className="clay-raised-sm rounded-2xl p-3 border border-primary/20 space-y-2 bg-primary/5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                    <Zap size={13} /> Active Itinerary
                  </span>
                  <span className="text-[11px] font-semibold text-foreground">
                    {plan.days.length} Day{plan.days.length > 1 ? "s" : ""} · {plan.days.reduce((a, d) => a + d.stops.length, 0)} stops
                  </span>
                </div>
                <button
                  onClick={onOpenPlan}
                  className="clay-primary w-full py-2 rounded-xl text-xs font-bold text-white shadow-sm flex items-center justify-center gap-1.5 transition-transform hover:scale-[1.02]"
                >
                  <CalendarDays size={14} />
                  <span>Open Route Timeline</span>
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-foreground">
                  <span className="flex items-center gap-1.5">
                    <Zap size={14} className="text-primary" /> Instant Route Builder
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => onQuickPlan(1)}
                    className="clay-raised-sm py-2 px-2.5 rounded-xl text-xs font-bold text-foreground hover:clay-lift hover:text-primary transition-all flex items-center justify-center gap-1 text-center"
                  >
                    <span>⚡ 1-Day Tour</span>
                  </button>
                  <button
                    onClick={() => onQuickPlan(2)}
                    className="clay-raised-sm py-2 px-2.5 rounded-xl text-xs font-bold text-foreground hover:clay-lift hover:text-primary transition-all flex items-center justify-center gap-1 text-center"
                  >
                    <span>🌴 Weekend</span>
                  </button>
                </div>
              </div>
            )}

            {/* Saved Places Pocket Tray */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-foreground">
                <span className="flex items-center gap-1.5">
                  <Heart size={14} className="text-rose-500 fill-rose-500" />
                  Saved Places ({savedPlaces.length})
                </span>
                {savedPlaces.length > 0 && (
                  <button
                    onClick={() => onQuickPlan(Math.min(3, Math.max(1, Math.ceil(savedPlaces.length / 4))))}
                    className="text-[11px] font-bold text-primary hover:underline"
                  >
                    Plan with these →
                  </button>
                )}
              </div>

              {savedPlaces.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/60 p-2.5 text-center space-y-1">
                  <p className="text-[11px] text-muted-foreground">
                    Click ❤️ on any card to collect your favorites here and draft an instant route.
                  </p>
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1 -mr-1">
                  {savedPlaces.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => onOpenPlace(p)}
                      className="clay-raised-sm flex items-center gap-2 p-1.5 rounded-xl cursor-pointer hover:clay-lift transition-all group text-left"
                    >
                      <div className="relative h-9 w-9 shrink-0 rounded-lg overflow-hidden bg-surface">
                        <Image
                          src={resolvePlaceImage(p.imageUrl, p)}
                          alt={p.name}
                          fill
                          className="object-cover"
                          referrerPolicy="no-referrer"
                          sizes="36px"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                          {p.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                          <span>{CATEGORY_EMOJI[p.category]}</span>
                          <span className="truncate">{CATEGORY_LABEL[p.category]}</span>
                        </p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(p.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-muted-foreground hover:text-rose-500 transition-opacity"
                        title="Remove from saved"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Vibe Radar Shortcuts */}
            <div className="space-y-1.5 border-t border-border/40 pt-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                <Compass size={12} /> Vibe Shortcuts
              </span>
              <div className="flex flex-wrap gap-1.5">
                {VIBE_SHORTCUTS.map((item) => {
                  const isActive = activeCategory === item.cat;
                  return (
                    <button
                      key={item.cat}
                      onClick={() => onSelectCategory(isActive ? null : item.cat)}
                      className={cn(
                        "text-[10px] font-bold px-2 py-1 rounded-xl transition-all flex items-center gap-1",
                        isActive
                          ? "clay-primary text-white shadow-sm"
                          : "clay-raised-sm text-foreground hover:clay-lift"
                      )}
                    >
                      <span>{item.emoji}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
