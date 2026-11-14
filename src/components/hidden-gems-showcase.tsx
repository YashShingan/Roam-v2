"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Heart,
  MapPin,
  Navigation,
  Plus,
  Sparkles,
  Star,
} from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORY_EMOJI, CATEGORY_LABEL } from "@/lib/catalog";
import { useRoam } from "@/lib/store";
import type { Experience } from "@/lib/types";
import { resolvePlaceImage, getPlaceFallbackImage } from "@/lib/place-images";
import { PriceChip, useOpenNow } from "./cards";
import { cn, SPRING } from "./ui";

interface ShowcasePlace {
  id: string;
  name: string;
  category: Experience["category"];
  imageUrl: string;
  badge: string;
  quote: string;
  address: string;
  priceText?: string;
  durationMinutes: number;
  rawExp?: Experience;
}

const FALLBACK_GEMS: Record<string, ShowcasePlace[]> = {
  default: [
    {
      id: "gem-1",
      name: "Old Fort Lookout & Banyan Tree Trail",
      category: "nature",
      imageUrl: "https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=1200&q=80",
      badge: "🌿 Secluded Sunset Point",
      quote: "Zero noisy crowds, panoramic views of the entire valley, and century-old stone steps.",
      address: "Heritage Ridge Trail",
      priceText: "Free entry",
      durationMinutes: 90,
    },
    {
      id: "gem-2",
      name: "Historic Heritage Wada & Stone Courtyard",
      category: "culture",
      imageUrl: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80",
      badge: "🏰 18th-Century Architecture",
      quote: "Intricate teakwood arches and peaceful inner courtyards tucked right behind the main bazaar.",
      address: "Old Town Heritage Quarter",
      priceText: "₹20 pp",
      durationMinutes: 60,
    },
    {
      id: "gem-3",
      name: "Secret Artisanal Clay & Brass Workshop",
      category: "workshop",
      imageUrl: "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1200&q=80",
      badge: "✨ Master Craftsman",
      quote: "4th generation artisans shaping traditional pottery; visitors can try spinning the wheel.",
      address: "Potters Colony Lane",
      priceText: "Free to observe",
      durationMinutes: 45,
    },
    {
      id: "gem-4",
      name: "Hidden Forest Stream & Rock Pools",
      category: "adventure",
      imageUrl: "https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=1200&q=80",
      badge: "🌊 Pristine Nature Spot",
      quote: "Crystal clear monsoon springs and tranquil forest shade far away from highway traffic.",
      address: "Valley Foothills",
      priceText: "Free entry",
      durationMinutes: 120,
    },
  ],
};

export function HiddenGemsShowcase({
  places,
  cityName,
  onOpenPlace,
  onAddToTrip,
  className,
}: {
  places: Experience[];
  cityName: string;
  onOpenPlace: (exp: Experience) => void;
  onAddToTrip?: (exp: Experience) => void;
  className?: string;
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [liveImageMap, setLiveImageMap] = useState<Record<string, string>>({});
  const saved = useRoam((s) => s.saved);
  const toggleSaved = useRoam((s) => s.toggleSaved);

  // Extract best hidden gems with real images from the live place dataset
  const showcaseItems: ShowcasePlace[] = useMemo(() => {
    const withPhotos = places.filter(
      (p) =>
        (p.community.hiddenGem || p.community.mentions > 0 || p.popularityScore > 0.4) &&
        p.imageUrl
    );

    const gems = (withPhotos.length > 0 ? withPhotos : places.filter((p) => p.imageUrl))
      .slice(0, 8)
      .map((p) => {
        const quoteText =
          p.community.quotes[0]?.text ??
          p.description ??
          `One of the most loved spots in ${cityName} discovered through open community signal.`;
        return {
          id: p.id,
          name: p.name,
          category: p.category,
          imageUrl: resolvePlaceImage(p.imageUrl, p),
          badge: p.community.hiddenGem ? "🌿 Verified Hidden Gem" : "✨ Top Community Pick",
          quote: quoteText.slice(0, 140) + (quoteText.length > 140 ? "…" : ""),
          address: p.address || cityName,
          durationMinutes: p.durationMinutes,
          rawExp: p,
        };
      });

    if (gems.length > 0) return gems;
    return FALLBACK_GEMS.default;
  }, [places, cityName]);

  // Dynamically resolve high-res Wikipedia / Wikimedia photos for showcase items
  useEffect(() => {
    let active = true;
    showcaseItems.forEach((item) => {
      const initial = item.imageUrl;
      if (!initial.includes("wikimedia.org") && item.name) {
        const q = new URLSearchParams({
          name: item.name,
          city: cityName,
          ...(item.rawExp?.lat !== undefined ? { lat: String(item.rawExp.lat) } : {}),
          ...(item.rawExp?.lon !== undefined ? { lon: String(item.rawExp.lon) } : {}),
        });
        fetch(`/api/places/image?${q.toString()}`)
          .then((res) => res.json())
          .then((data: { url?: string }) => {
            if (active && typeof data.url === "string" && data.url) {
              const photoUrl = data.url;
              setLiveImageMap((prev) => ({ ...prev, [item.id]: photoUrl }));
            }
          })
          .catch(() => {});
      }
    });
    return () => {
      active = false;
    };
  }, [showcaseItems, cityName]);

  // Keep index in bounds if places change
  useEffect(() => {
    if (currentIndex >= showcaseItems.length) {
      setCurrentIndex(0);
    }
  }, [showcaseItems.length, currentIndex]);

  const nextSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % showcaseItems.length);
  }, [showcaseItems.length]);

  const prevSlide = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + showcaseItems.length) % showcaseItems.length);
  }, [showcaseItems.length]);

  // Autoplay timer
  useEffect(() => {
    if (isPaused || showcaseItems.length <= 1) return;
    const interval = setInterval(nextSlide, 7000);
    return () => clearInterval(interval);
  }, [isPaused, nextSlide, showcaseItems.length]);

  const activeItem = showcaseItems[currentIndex] ?? showcaseItems[0];
  if (!activeItem) return null;

  const isCurrentSaved = activeItem.rawExp ? saved.includes(activeItem.rawExp.id) : false;

  return (
    <section
      aria-label="Hidden Gems & Highlights Showcase"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={cn("clay-raised-lg relative overflow-hidden group", className)}
    >
      {/* Top Banner Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 bg-card/75 border-b border-border/40 backdrop-blur-md z-20 relative">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <Sparkles size={15} />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-bold tracking-tight text-foreground flex items-center gap-1.5">
              <span>Hidden Gems & Curated Window</span>
              <span className="hidden sm:inline-block text-muted-foreground font-normal">
                — {cityName.split(",")[0]}
              </span>
            </h2>
          </div>
        </div>

        {/* Carousel controls */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-muted-foreground mr-1">
            {currentIndex + 1} / {showcaseItems.length}
          </span>
          <button
            onClick={prevSlide}
            aria-label="Previous hidden gem"
            className="clay-raised-sm flex h-8 w-8 items-center justify-center rounded-full text-foreground/80 hover:text-primary transition-all active:scale-95"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={nextSlide}
            aria-label="Next hidden gem"
            className="clay-raised-sm flex h-8 w-8 items-center justify-center rounded-full text-foreground/80 hover:text-primary transition-all active:scale-95"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Main Sliding Viewport */}
      <div className="relative h-[360px] sm:h-[400px] lg:h-[440px] w-full overflow-hidden bg-surface">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeItem.id}
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="absolute inset-0"
          >
            {/* Background Image */}
            <Image
              src={liveImageMap[activeItem.id] || activeItem.imageUrl}
              alt={activeItem.name}
              fill
              sizes="(max-width: 1280px) 100vw, 1200px"
              priority
              className="object-cover"
              referrerPolicy="no-referrer"
              onError={() => {
                const fallback = getPlaceFallbackImage(
                  activeItem.rawExp ?? { name: activeItem.name, category: activeItem.category }
                );
                setLiveImageMap((prev) => ({ ...prev, [activeItem.id]: fallback }));
              }}
            />

            {/* Gradient Overlays for High Contrast Readability */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent hidden sm:block" />

            {/* Top Floating Badge & Save Button */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2 z-10">
              <div className="flex flex-wrap gap-2">
                <span className="clay-raised-sm rounded-full bg-black/60 px-3 py-1 text-xs font-bold text-white backdrop-blur-md border border-white/20 flex items-center gap-1.5">
                  <Star size={12} className="fill-amber-400 text-amber-400" />
                  {activeItem.badge}
                </span>
                <span className="rounded-full bg-black/50 px-2.5 py-1 text-xs font-semibold text-white/90 backdrop-blur-md">
                  {CATEGORY_EMOJI[activeItem.category]} {CATEGORY_LABEL[activeItem.category]}
                </span>
              </div>

              {activeItem.rawExp && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeItem.rawExp) toggleSaved(activeItem.rawExp.id);
                  }}
                  aria-label="Bookmark this gem"
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md border border-white/20 transition-all hover:scale-110",
                    isCurrentSaved && "bg-primary text-white"
                  )}
                >
                  <Heart
                    size={16}
                    className={isCurrentSaved ? "fill-white text-white" : "text-white"}
                  />
                </button>
              )}
            </div>

            {/* Bottom Content Card */}
            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 text-white z-10">
              <div className="max-w-3xl space-y-2 sm:space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-white/80">
                  <span className="flex items-center gap-1">
                    <MapPin size={13} className="text-primary" />
                    {activeItem.address.split(",").slice(0, 2).join(",")}
                  </span>
                  <span>•</span>
                  <span>⏱ ~{activeItem.durationMinutes} mins explore time</span>
                  {activeItem.priceText && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-emerald-300">
                        {activeItem.priceText}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white drop-shadow-md">
                  {activeItem.name}
                </h3>

                <p className="text-xs sm:text-sm text-white/90 italic line-clamp-2 max-w-2xl bg-black/30 p-2 sm:p-2.5 rounded-xl backdrop-blur-sm border border-white/10">
                  “{activeItem.quote}”
                </p>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1 sm:pt-2">
                  {activeItem.rawExp && (
                    <button
                      onClick={() => onOpenPlace(activeItem.rawExp!)}
                      className="clay-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-lg transition-transform hover:scale-[1.03] active:scale-95"
                    >
                      <Compass size={15} />
                      <span>Explore Gem Details</span>
                    </button>
                  )}

                  {activeItem.rawExp && onAddToTrip && (
                    <button
                      onClick={() => onAddToTrip(activeItem.rawExp!)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 hover:bg-white/30 backdrop-blur-md px-3.5 py-2 text-xs sm:text-sm font-semibold text-white border border-white/25 transition-all"
                    >
                      <Plus size={15} />
                      <span>Add to Plan</span>
                    </button>
                  )}

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${activeItem.name} ${cityName}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-black/40 hover:bg-black/60 backdrop-blur-md px-3 py-2 text-xs font-semibold text-white/90 border border-white/15 transition-all"
                  >
                    <Navigation size={13} />
                    <span className="hidden sm:inline">Directions</span>
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Thumbnail Preview Strip */}
        <div className="absolute right-4 bottom-6 z-20 hidden lg:flex items-center gap-2 bg-black/40 p-1.5 rounded-2xl backdrop-blur-md border border-white/15">
          {showcaseItems.slice(0, 5).map((item, idx) => (
            <button
              key={item.id}
              onClick={() => setCurrentIndex(idx)}
              className={cn(
                "relative h-12 w-16 rounded-xl overflow-hidden border-2 transition-all",
                currentIndex === idx
                  ? "border-primary scale-105 shadow-md"
                  : "border-transparent opacity-60 hover:opacity-100"
              )}
            >
              <Image
                src={liveImageMap[item.id] || item.imageUrl}
                alt={item.name}
                fill
                sizes="64px"
                className="object-cover"
              referrerPolicy="no-referrer"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Progress Bar / Dots */}
      <div className="flex items-center justify-center gap-1.5 py-2.5 bg-card/90 border-t border-border/40">
        {showcaseItems.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrentIndex(i)}
            aria-label={`Go to slide ${i + 1}`}
            className={cn(
              "h-1.5 rounded-full transition-all duration-300",
              currentIndex === i ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
            )}
          />
        ))}
      </div>
    </section>
  );
}
