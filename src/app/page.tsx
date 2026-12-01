"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, CalendarDays, Grid3X3, Map as MapIcon, Mic, Moon, Sun, Waves } from "lucide-react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState , useSyncExternalStore } from "react";
import { toast } from "sonner";
import type { Action, Category, Experience, Filters, TripPlan } from "@/lib/types";
import { useRoam } from "@/lib/store";
import { CardSkeletons, PlaceGrid, applyFilters } from "@/components/cards";
import { CityDialog, DEFAULT_FILTERS, FilterBar } from "@/components/filters";
import { Hero } from "@/components/hero";
import { Navbar } from "@/components/navbar";
import { TravelQuoteCard } from "@/components/travel-quote";
import { HiddenGemsShowcase } from "@/components/hidden-gems-showcase";
import { DesktopCompanion } from "@/components/desktop-companion";
import { TravelVibesSection } from "@/components/travel-vibes-section";
import { StatsStorySection } from "@/components/stats-story-section";
import { ValuesSection } from "@/components/values-section";
import { RadioPlayer } from "@/components/radio-player";
import { DetailDialog } from "@/components/detail";
import { PulseView } from "@/components/pulse";
import { PlanSheet, type ReplanOptions } from "@/components/plan";
import { CompareSheet, CompareTray } from "@/components/compare";
import { VoicePanel } from "@/components/voice";
import { ProviderModal } from "@/components/provider-modal";
import { recomputePlanMetrics } from "@/lib/planner";
import { deriveStopPriceInfo } from "@/lib/price-engine";
import { adaptPlanForWeather, trimPlanForLateRunning, rescheduleDayPlan } from "@/lib/circumstance-adapter";
import { startLiveScrape, pollJob } from "@/lib/live-backend";
import { useTwinStore } from "@/lib/twin-store";
import { speakWithCoordination } from "@/lib/voice-utils";
import {
  Attribution,
  HealthDrawer,
  KeyboardHelp,
  OfflineBanner,
  RecentStrip,
  ScrollProgress,
  useKeyboardShortcuts,
} from "@/components/panels";
import { Button, ErrorBoundary, cn, SPRING } from "@/components/ui";

const MapView = dynamic(() => import("@/components/map").then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="skeleton-shimmer h-[72vh] w-full rounded-[22px]" />,
});

const MascotWidget = dynamic(
  () => import("@/components/mascot").then((m) => m.MascotWidget),
  { ssr: false }
);

interface PlacesResponse {
  city: string;
  cityLabel: string;
  lat: number;
  lon: number;
  radiusKm: number;
  places: Experience[];
  degraded: boolean;
  pending: boolean;
  collecting?: {
    status: string;
    startedAt: number;
    sourcesDone: number;
    sourcesTotal: number;
    places: number;
    error?: string;
  };
  error?: string;
}

type View = "grid" | "map" | "pulse";

export default function Home() {
  const [city, setCity] = useState<string>("");
  const [filters, setFilters] = useState<Filters>({ ...DEFAULT_FILTERS });
  const [view, setView] = useState<View>("grid");
  const [detail, setDetail] = useState<Experience | null>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const [planOpen, setPlanOpen] = useState(false);
  const [defaultPlanDays, setDefaultPlanDays] = useState<number>(1);
  const [providerOpen, setProviderOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [healthOpen, setHealthOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [confettiAt, setConfettiAt] = useState<{ x: number; y: number } | null>(null);
  const queryClient = useQueryClient();
  // SSR hydration guard (React-documented pattern; no setState-in-effect)

  const saved = useRoam((s) => s.saved);
  const toggleSaved = useRoam((s) => s.toggleSaved);
  const plan = useRoam((s) => s.plan);
  const setPlan = useRoam((s) => s.setPlan);
  const setLastCity = useRoam((s) => s.setLastCity);
  const compare = useRoam((s) => s.compare);
  const { theme, setTheme } = useTheme();

  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // ── boot: URL → lastCity → default ────────────────────────────────────────
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const urlCity = sp.get("city");
    const last = useRoam.getState().lastCity;
    setCity(urlCity || last || "Pune");
    const urlView = sp.get("view");
    if (urlView === "map" || urlView === "pulse") setView(urlView);
    const tripId = sp.get("trip");
    if (tripId) {
      fetch(`/api/trip/${tripId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j: { plan?: TripPlan } | null) => {
          if (j?.plan) {
            setPlan(j.plan);
            setPlanOpen(true);
            toast.success("Shared trip loaded");
          }
        })
        .catch(() => toast.error("Couldn't load the shared trip"));
    }
    // hydrate filters from URL
    const cats = sp.get("cats");
    setFilters((f) => ({
      ...f,
      q: sp.get("q") ?? "",
      categories: cats ? (cats.split(",") as Category[]) : [],
      budget: sp.get("budget") ? Number(sp.get("budget")) : null,
      sort: (sp.get("sort") as Filters["sort"]) ?? "smart",
      openNow: sp.get("open") === "1",
      hiddenGem: sp.get("gem") === "1",
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── URL sync (debounced to avoid browser history thrashing during rapid typing) ──
  useEffect(() => {
    if (!city || !mounted) return;
    const timer = setTimeout(() => {
      const sp = new URLSearchParams();
      sp.set("city", city);
      if (view !== "grid") sp.set("view", view);
      if (filters.q) sp.set("q", filters.q);
      if (filters.categories.length) sp.set("cats", filters.categories.join(","));
      if (filters.budget) sp.set("budget", String(filters.budget));
      if (filters.sort !== "smart") sp.set("sort", filters.sort);
      if (filters.openNow) sp.set("open", "1");
      if (filters.hiddenGem) sp.set("gem", "1");
      window.history.replaceState(null, "", `?${sp.toString()}`);
    }, 200);
    return () => clearTimeout(timer);
  }, [city, view, filters, mounted]);

  // ── data queries ──────────────────────────────────────────────────────────
  // Render-first: the API returns stored places instantly and keeps scraping
  // in the background — poll every 4 s while `pending` so new places appear live.
  const placesQuery = useQuery<PlacesResponse>({
    queryKey: ["places", city],
    queryFn: async () => {
      const res = await fetch(`/api/places?city=${encodeURIComponent(city)}&radius=15`);
      const j = (await res.json()) as PlacesResponse;
      if (!res.ok) throw new Error(j.error ?? "places failed");
      return j;
    },
    enabled: !!city,
    staleTime: 5 * 60 * 1000,
    refetchInterval: (query) => (query.state.data?.pending ? 4000 : false),
    refetchIntervalInBackground: true,
    retry: 1,
  });

  const statsQuery = useQuery({
    queryKey: ["stats", city],
    queryFn: async () => {
      const res = await fetch(`/api/stats?city=${encodeURIComponent(city)}`);
      if (!res.ok) throw new Error("stats failed");
      return (await res.json()) as import("@/lib/types").CityStats;
    },
    enabled: !!city && !!placesQuery.data,
  });

  const weatherQuery = useQuery({
    queryKey: ["weather", city, placesQuery.data?.lat],
    queryFn: async () => {
      const res = await fetch(`/api/weather?lat=${placesQuery.data?.lat}&lon=${placesQuery.data?.lon}`);
      if (!res.ok) throw new Error("weather unavailable");
      return (await res.json()) as { tempC: number; label: string; emoji: string; sunset: string; sunrise: string; goldenHour: boolean };
    },
    enabled: !!placesQuery.data?.lat,
    staleTime: 30 * 60 * 1000,
    retry: 1,
  });

  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: async () => {
      const res = await fetch("/api/health/sources");
      if (!res.ok) throw new Error("health unavailable");
      return (await res.json()) as { collectors: { ok: boolean }[] };
    },
    enabled: !!placesQuery.data,
    retry: 0,
  });

  const places = placesQuery.data?.places ?? [];
  const filtered = useMemo(() => applyFilters(places, filters, saved, null), [places, filters, saved]);

  // toast once when the background discovery finishes
  const wasPending = useRef(false);
  useEffect(() => {
    const pending = !!placesQuery.data?.pending;
    if (wasPending.current && !pending && placesQuery.data) {
      toast.success(`Discovery complete — ${placesQuery.data.places.length} places for ${city}`);
    }
    wasPending.current = pending;
  }, [placesQuery.data, city]);

  // ── handlers ──────────────────────────────────────────────────────────────
  const selectCity = useCallback(
    (c: string, label: string, lat?: number, lon?: number) => {
      setCity(c);
      setCityOpen(false);
      setLastCity(c);
      setFocusedIdx(0);
      const current = useRoam.getState().plan;
      if (current && current.city.toLowerCase() !== c.toLowerCase()) {
        setPlan(null);
      }
      void lat;
      void lon;
    },
    [setLastCity, setPlan],
  );

  // If active city does not match the persisted plan, clear stale plan so routes don't cross cities
  useEffect(() => {
    if (city && plan && plan.city.toLowerCase() !== city.toLowerCase()) {
      setPlan(null);
    }
  }, [city, plan, setPlan]);

  const replanRef = useRef<(req: ReplanOptions & { budget?: number }) => Promise<void>>(async () => {});

  const replan = useCallback(
    async (
      req: ReplanOptions & { budget?: number },
    ) => {
      const effectiveInterests =
        req.interests !== undefined
          ? req.interests
          : filters.categories.length > 0
            ? filters.categories
            : undefined;
      const effectiveBudget = req.budget !== undefined ? req.budget : (filters.budget ?? undefined);
      toast.message(
        `Planning ${req.days} day${req.days > 1 ? "s" : ""} route in ${city}${
          effectiveInterests?.length ? ` (${effectiveInterests.join(", ")})` : ""
        }…`,
      );
      try {
        const res = await fetch("/api/trip/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            city,
            days: req.days,
            hoursPerDay: req.hoursPerDay,
            interests: effectiveInterests,
            strictCategories: req.strictCategories ?? true,
            selectedPlaceIds: req.selectedPlaceIds,
            lockedPlaceIds: req.lockedPlaceIds,
            excludedPlaceIds: req.excludedPlaceIds,
            budget: effectiveBudget,
            vibe: req.vibe,
            transportMode: req.transportMode,
            timeMode: req.timeMode,
            startAnchor: req.startAnchor,
            includeBreakfast: req.includeBreakfast,
            includeLunch: req.includeLunch,
            includeDinner: req.includeDinner,
            persona: req.persona,
            groupSize: req.groupSize,
            accessibleOnly: req.accessibleOnly,
            startHour: req.startHour,
            endHour: req.endHour,
          }),
        });
        const j = (await res.json()) as { plan?: TripPlan; error?: string };
        if (!res.ok || !j.plan) {
          if (res.status === 404 || j.error?.toLowerCase().includes("no places")) {
            toast.info(
              `This is the first time I'm searching for ${city}! Harvesting authentic spots now — give me just a moment…`,
              { duration: 8000 },
            );
            try {
              const scrape = await startLiveScrape(city);
              let activeJobId = scrape.job_id;
              let attempts = 0;
              const pollInterval = setInterval(async () => {
                attempts++;
                if (attempts > 30) {
                  clearInterval(pollInterval);
                  return;
                }
                const st = await pollJob(activeJobId, city);
                if (st.job_id !== activeJobId) activeJobId = st.job_id;
                if (st.status === "done" || (st.result?.stored && st.result.stored > 0)) {
                  clearInterval(pollInterval);
                  await placesQuery.refetch();
                  toast.success(`Discovered ${st.result?.stored ?? "authentic"} spots for ${city}! Building your route…`);
                  void replanRef.current(req);
                } else if (st.status === "error") {
                  clearInterval(pollInterval);
                  toast.error(`Auto-harvest: ${st.error || "Could not retrieve places"}`);
                }
              }, 2500);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Auto-discovery failed");
            }
            return;
          }
          throw new Error(j.error ?? "planning failed");
        }
        setPlan(j.plan);
        setPlanOpen(true);
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("roam:trip-planned", {
              detail: {
                stopsCount: j.plan.days.reduce((a, d) => a + d.stops.length, 0),
                city: j.plan.cityLabel,
              },
            }),
          );
        }
        toast.success(`Route ready — ${j.plan.days.reduce((a, d) => a + d.stops.length, 0)} stops`);
        if (j.plan.voiceSummary && !voiceOpen) {
          speakWithCoordination(j.plan.voiceSummary.slice(0, 320), "en-IN");
        }
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Planning failed");
      }
    },
    [city, setPlan, filters.categories, filters.budget, voiceOpen, placesQuery],
  );

  useEffect(() => {
    replanRef.current = replan;
  }, [replan]);

  const handleTriggerLiveScrape = useCallback(
    async (targetCity?: string) => {
      const c = targetCity || city;
      toast.loading(`Harvesting live authentic spots for ${c}…`, { id: `scrape-${c}` });
      try {
        const job = await startLiveScrape(c);
        let attempts = 0;
        let activeJobId = job.job_id;
        const interval = setInterval(async () => {
          attempts++;
          if (attempts > 30) {
            clearInterval(interval);
            toast.dismiss(`scrape-${c}`);
            return;
          }
          const st = await pollJob(activeJobId, c);
          if (st.job_id !== activeJobId) activeJobId = st.job_id;
          if (st.status === "done" || (st.result?.stored && st.result.stored > 0)) {
            clearInterval(interval);
            toast.dismiss(`scrape-${c}`);
            await placesQuery.refetch();
            toast.success(`Harvest complete! Added ${st.result?.stored ?? ""} places for ${c}.`);
          } else if (st.status === "error") {
            clearInterval(interval);
            toast.dismiss(`scrape-${c}`);
            toast.error(`Live scrape: ${st.error || "Failed"}`);
          }
        }, 2500);
      } catch (e) {
        toast.dismiss(`scrape-${c}`);
        toast.error(e instanceof Error ? e.message : "Live scrape failed");
      }
    },
    [city, placesQuery],
  );

  const applyStopMutation = (a: Action): void => {
    const current = useRoam.getState().plan;
    if (a.type === "reschedule_day" && current) {
      const dayIdx = Math.max(0, Math.min(a.day - 1, current.days.length - 1));
      const res = rescheduleDayPlan(current, dayIdx, a.maxHours, {
        startHour: a.startHour,
        endHour: a.endHour,
      });
      setPlan(res.plan);
      setPlanOpen(true);
      toast.success(`Day ${a.day} rescheduled to ${a.maxHours}h max (${res.plan.days[dayIdx].stops.length} stops)`);
      if (res.plan.voiceSummary && !voiceOpen) {
        speakWithCoordination(`Rescheduled Day ${a.day} to fit your ${a.maxHours} hour limit.`, "en-IN");
      }
      return;
    }
    if (a.type === "add_stop") {
      let target = places.find(
        (p) =>
          p.name.toLowerCase().includes(a.name.toLowerCase()) ||
          a.name.toLowerCase().includes(p.name.toLowerCase()),
      );

      // If exact place name not found, search by category / semantic role if specified
      if (!target) {
        const existingNames = new Set(
          current?.days.flatMap((d) => d.stops.map((s) => s.name.toLowerCase())) ?? [],
        );
        const low = a.name.toLowerCase();
        let desiredCat: (typeof places)[number]["category"] | null = null;
        if (/breakfast|cafe|chai|tea|bakery|coffee|food|lunch|dinner|restaurant|eat|misal/i.test(low))
          desiredCat = "food";
        else if (/culture|history|fort|palace|museum|temple|monument/i.test(low))
          desiredCat = "culture";
        else if (/nature|park|garden|lake|hill|waterfall/i.test(low)) desiredCat = "nature";
        else if (/market|bazaar|bazar|shopping/i.test(low)) desiredCat = "market";
        else if (/adventure|trek|hike/i.test(low)) desiredCat = "adventure";

        if (desiredCat) {
          target = places.find(
            (p) => p.category === desiredCat && !existingNames.has(p.name.toLowerCase()),
          );
        }
        if (!target) {
          target = places.find((p) => !existingNames.has(p.name.toLowerCase()));
        }
      }

      if (!target) {
        toast.message(`No matching place found for “${a.name}”.`);
        return;
      }
      if (!current) {
        void replan({
          days: 1,
          hoursPerDay: 8,
          selectedPlaceIds: [target.id],
          timeMode: "recommended",
        });
        return;
      }
      const next: TripPlan = structuredClone(current);
      const targetDayIdx =
        a.day !== undefined ? Math.min(Math.max(a.day - 1, 0), next.days.length - 1) : 0;
      const targetStops = next.days[targetDayIdx].stops;

      const priceInfo = deriveStopPriceInfo(target);
      const newStop: (typeof targetStops)[number] = {
        experienceId: target.id,
        name: target.name,
        category: target.category,
        slotStart: "09:00",
        slotEnd: "10:00",
        travelMinFromPrev: 10,
        lat: target.lat,
        lon: target.lon,
        durationMinutes: target.durationMinutes,
        pricePerPerson: priceInfo.pricePerPerson,
        priceBasis: priceInfo.priceBasis,
        priceMin: priceInfo.priceMin,
        priceMax: priceInfo.priceMax,
        priceQuote: priceInfo.priceQuote,
        imageUrl: target.imageUrl,
        note: "Added to route",
      };

      let insertIdx = targetStops.length;
      if (a.slot === "morning") {
        const hasBreakfast =
          targetStops[0]?.category === "food" || /breakfast/i.test(targetStops[0]?.note || "");
        insertIdx = hasBreakfast && targetStops.length > 1 ? 1 : 0;
      } else if (a.slot === "afternoon") {
        const lunchIdx = targetStops.findIndex(
          (s) => s.category === "food" || /lunch/i.test(s.note || ""),
        );
        insertIdx = lunchIdx >= 0 ? lunchIdx + 1 : Math.max(0, Math.floor(targetStops.length / 2));
      } else if (a.slot === "evening") {
        const dinnerIdx = targetStops.findIndex((s) => /dinner/i.test(s.note || ""));
        insertIdx = dinnerIdx >= 0 ? dinnerIdx : targetStops.length;
      }

      targetStops.splice(insertIdx, 0, newStop);
      setPlan(recomputePlanMetrics(next, { reslot: true }));
      setPlanOpen(true);
      const slotDesc = a.slot ? ` (${a.slot})` : "";
      toast.success(target.name, {
        description: `Added to Day ${targetDayIdx + 1} route${slotDesc} · Balanced with fatigue pacing`,
        action: {
          label: "View Route",
          onClick: () => setPlanOpen(true),
        },
      });
    }
    if (a.type === "move_stop" && current) {
      const next: TripPlan = structuredClone(current);
      const query = a.name.toLowerCase().trim();
      let movedStop: (typeof next.days)[number]["stops"][number] | null = null;
      let fromDayIdx = -1;

      const searchDayIndices =
        a.fromDay !== undefined && a.fromDay >= 1 && a.fromDay <= next.days.length
          ? [a.fromDay - 1]
          : next.days.map((_, i) => i);

      for (const dIdx of searchDayIndices) {
        const sIdx = next.days[dIdx].stops.findIndex(
          (s) => s.name.toLowerCase().includes(query) || query.includes(s.name.toLowerCase()),
        );
        if (sIdx >= 0) {
          [movedStop] = next.days[dIdx].stops.splice(sIdx, 1);
          fromDayIdx = dIdx;
          break;
        }
      }

      if (!movedStop) {
        toast.message(`"${a.name}" isn't in your current itinerary.`);
        return;
      }

      const targetDayIdx = Math.min(Math.max(a.toDay - 1, 0), 6);
      while (next.days.length <= targetDayIdx) {
        next.days.push({ stops: [], totalHours: 0, walkKm: 0 });
      }

      const targetStops = next.days[targetDayIdx].stops;

      let resolvedSlot = a.slot;
      if (!resolvedSlot) {
        const isBfast =
          movedStop.category === "food" &&
          (movedStop.timeOfDay === "breakfast" ||
            (movedStop.slotStart && movedStop.slotStart < "11:30") ||
            /breakfast|cafe|chai|tea|bakery|coffee|idli|dosa|poha|misal/i.test(movedStop.name));
        const isLunch =
          movedStop.timeOfDay === "lunch" ||
          (movedStop.slotStart && movedStop.slotStart >= "11:30" && movedStop.slotStart < "16:00") ||
          (movedStop.category === "food" && /thali|biryani|dining|restaurant|kitchen|bhojanalay/i.test(movedStop.name));
        const isDinner =
          movedStop.timeOfDay === "dinner" ||
          (movedStop.slotStart && movedStop.slotStart >= "18:30");

        if (isBfast) resolvedSlot = "morning";
        else if (isLunch) resolvedSlot = "afternoon";
        else if (isDinner) resolvedSlot = "evening";
        else if (movedStop.slotStart && movedStop.slotStart < "12:00") resolvedSlot = "morning";
        else if (movedStop.slotStart && movedStop.slotStart < "17:00") resolvedSlot = "afternoon";
      }

      let insertIdx = targetStops.length;
      if (resolvedSlot === "morning") {
        const hasBreakfast =
          targetStops[0]?.category === "food" || /breakfast/i.test(targetStops[0]?.note || "");
        insertIdx = hasBreakfast && targetStops.length > 1 ? 1 : 0;
      } else if (resolvedSlot === "afternoon") {
        const lunchIdx = targetStops.findIndex(
          (s) => s.category === "food" || /lunch/i.test(s.note || ""),
        );
        insertIdx = lunchIdx >= 0 ? lunchIdx + 1 : Math.max(0, Math.floor(targetStops.length / 2));
      } else if (resolvedSlot === "evening") {
        const dinnerIdx = targetStops.findIndex((s) => /dinner/i.test(s.note || ""));
        insertIdx = dinnerIdx >= 0 ? dinnerIdx : targetStops.length;
      }

      targetStops.splice(insertIdx, 0, movedStop);

      const recomputed = recomputePlanMetrics(next, { reslot: true });
      setPlan(recomputed);
      setPlanOpen(true);
      const slotDesc = resolvedSlot ? ` in the ${resolvedSlot}` : "";
      toast.success(`Moved "${movedStop.name}" to Day ${targetDayIdx + 1}${slotDesc}`);
    }
    if (a.type === "swap_stops" && current) {
      const next: TripPlan = structuredClone(current);
      const queryA = a.stopA.toLowerCase().trim();
      const queryB = a.stopB.toLowerCase().trim();

      let stopAObj: (typeof next.days)[number]["stops"][number] | null = null;
      let dayAIdx = -1;
      let stopAIdx = -1;

      let stopBObj: (typeof next.days)[number]["stops"][number] | null = null;
      let dayBIdx = -1;
      let stopBIdx = -1;

      const searchIndicesA =
        a.dayA !== undefined && a.dayA >= 1 && a.dayA <= next.days.length
          ? [a.dayA - 1]
          : next.days.map((_, i) => i);

      for (const dIdx of searchIndicesA) {
        const sIdx = next.days[dIdx].stops.findIndex(
          (s) => s.name.toLowerCase().includes(queryA) || queryA.includes(s.name.toLowerCase()),
        );
        if (sIdx >= 0) {
          stopAObj = next.days[dIdx].stops[sIdx];
          dayAIdx = dIdx;
          stopAIdx = sIdx;
          break;
        }
      }

      const searchIndicesB =
        a.dayB !== undefined && a.dayB >= 1 && a.dayB <= next.days.length
          ? [a.dayB - 1]
          : next.days.map((_, i) => i);

      for (const dIdx of searchIndicesB) {
        const sIdx = next.days[dIdx].stops.findIndex(
          (s) =>
            (s.name.toLowerCase().includes(queryB) || queryB.includes(s.name.toLowerCase())) &&
            !(dIdx === dayAIdx && sIdx === stopAIdx),
        );
        if (sIdx >= 0) {
          stopBObj = next.days[dIdx].stops[sIdx];
          dayBIdx = dIdx;
          stopBIdx = sIdx;
          break;
        }
      }

      // Case 1: Both stops are already in the active itinerary -> Swap positions
      if (stopAObj && stopBObj && dayAIdx !== -1 && dayBIdx !== -1) {
        next.days[dayAIdx].stops[stopAIdx] = stopBObj;
        next.days[dayBIdx].stops[stopBIdx] = stopAObj;

        const recomputed = recomputePlanMetrics(next, { reslot: true });
        setPlan(recomputed);
        setPlanOpen(true);
        toast.success(
          `Swapped "${stopAObj.name}" (Day ${dayAIdx + 1}) with "${stopBObj.name}" (Day ${dayBIdx + 1})`,
        );
        return;
      }

      // Case 2: stopA is in the itinerary, but stopB is a place from the city catalog or a generic request
      if (stopAObj && dayAIdx !== -1 && stopAIdx !== -1) {
        const existingNames = new Set(
          next.days.flatMap((d) => d.stops.map((s) => s.name.toLowerCase())),
        );
        let replacementPlace = places.find(
          (p) =>
            (p.name.toLowerCase().includes(queryB) || queryB.includes(p.name.toLowerCase())) &&
            !existingNames.has(p.name.toLowerCase()),
        );

        if (!replacementPlace) {
          // If queryB is "some other place", "another place", "something else", or not found by exact name:
          // Pick a matching authentic place of the same category not already in the plan
          replacementPlace = places.find(
            (p) =>
              p.category === stopAObj.category &&
              !existingNames.has(p.name.toLowerCase()) &&
              p.name.toLowerCase() !== stopAObj.name.toLowerCase(),
          );
        }

        if (!replacementPlace) {
          // Pick any top-rated unvisited place
          replacementPlace = places.find((p) => !existingNames.has(p.name.toLowerCase()));
        }

        if (replacementPlace) {
          const priceInfo = deriveStopPriceInfo(replacementPlace);
          const newStop: (typeof next.days)[number]["stops"][number] = {
            experienceId: replacementPlace.id,
            name: replacementPlace.name,
            category: replacementPlace.category,
            slotStart: stopAObj.slotStart,
            slotEnd: stopAObj.slotEnd,
            travelMinFromPrev: stopAObj.travelMinFromPrev,
            lat: replacementPlace.lat,
            lon: replacementPlace.lon,
            durationMinutes: replacementPlace.durationMinutes,
            pricePerPerson: priceInfo.pricePerPerson,
            priceBasis: priceInfo.priceBasis,
            priceMin: priceInfo.priceMin,
            priceMax: priceInfo.priceMax,
            priceQuote: priceInfo.priceQuote,
            imageUrl: replacementPlace.imageUrl,
            note: `Replaced ${stopAObj.name}`,
          };
          next.days[dayAIdx].stops[stopAIdx] = newStop;
          const recomputed = recomputePlanMetrics(next, { reslot: true });
          setPlan(recomputed);
          setPlanOpen(true);
          toast.success(
            `Swapped "${stopAObj.name}" with "${replacementPlace.name}" in Day ${dayAIdx + 1}`,
          );
          return;
        }
      }

      toast.message(`Couldn't locate "${a.stopA}" in your current plan to swap.`);
    }
    if (a.type === "remove_stop" && current) {
      const next: TripPlan = structuredClone(current);
      let removedStopName: string | null = null;
      let removedFromDay = -1;

      const searchDayIndices =
        a.day !== undefined && a.day >= 1 && a.day <= next.days.length
          ? [a.day - 1]
          : next.days.map((_, i) => i);

      for (const dIdx of searchDayIndices) {
        const idx = next.days[dIdx].stops.findIndex(
          (s) =>
            s.name.toLowerCase().includes(a.name.toLowerCase()) ||
            a.name.toLowerCase().includes(s.name.toLowerCase()),
        );
        if (idx >= 0) {
          removedStopName = next.days[dIdx].stops[idx].name;
          next.days[dIdx].stops.splice(idx, 1);
          removedFromDay = dIdx + 1;
          break;
        }
      }

      if (removedStopName) {
        setPlan(recomputePlanMetrics(next, { reslot: true }));
        setPlanOpen(true);
        toast.success(`Removed "${removedStopName}" from Day ${removedFromDay}`);
      } else {
        toast.message(`“${a.name}” isn't in the plan.`);
      }
    }
    if (a.type === "reorder" && current) {
      const next: TripPlan = structuredClone(current);
      const stops = next.days[0].stops;
      const [moved] = stops.splice(Math.min(a.from, stops.length - 1), 1);
      if (moved) {
        stops.splice(Math.min(a.to, stops.length), 0, moved);
        setPlan(recomputePlanMetrics(next, { reslot: true }));
        toast.success("Route reordered");
      }
    }
  };

  const runActions = useCallback(
    (actions: Action[], _reply: string, _nlu: string): void => {
      for (const a of actions) {
        switch (a.type) {
          case "set_city":
            if (a.city && a.city.toLowerCase() !== "like" && a.city.length >= 3) {
              selectCity(a.city, a.city);
            }
            break;
          case "apply_filters":
            setFilters((f) => ({
              ...f,
              categories: a.categories?.length ? a.categories : f.categories,
              budget: a.budget ?? f.budget,
              timeOfDay: (a.timeOfDay as Filters["timeOfDay"]) ?? f.timeOfDay,
              openNow: a.openNow ?? f.openNow,
              hiddenGem: a.hiddenGem ?? f.hiddenGem,
            }));
            break;
          case "plan_trip": {
            if (a.city && a.city.toLowerCase() !== (city || "").toLowerCase()) {
              selectCity(a.city, a.city);
            }
            void replan({
              days: a.days,
              hoursPerDay: a.hoursPerDay,
              interests: a.interests,
              budget: a.budget,
              vibe: a.vibe,
              includeBreakfast: a.includeBreakfast,
              includeLunch: a.includeLunch,
              includeDinner: a.includeDinner,
              persona: a.persona,
              timeMode: a.timeMode,
              startAnchor: a.startAnchor,
              startHour: a.startHour,
              endHour: a.endHour,
            });
            setPlanOpen(true);
            break;
          }
          case "surprise_me": {
            const pool = places.filter((p) => p.community.hiddenGem).concat(places);
            const pick = pool[Math.floor(Math.random() * Math.min(pool.length, 20))];
            if (pick) {
              setDetail(pick);
              setConfettiAt({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
              setTimeout(() => setConfettiAt(null), 1600);
            }
            break;
          }
          case "compare": {
            const ids = a.names
              .map((n) => places.find((p) => p.name.toLowerCase().includes(n.toLowerCase()))?.id)
              .filter((x): x is string => !!x);
            if (ids.length >= 2) {
              useRoam.setState({ compare: ids.slice(0, 3) });
              setCompareOpen(true);
            } else toast.message("Couldn't find both of those to compare — check the names.");
            break;
          }
          case "read_day_plan": {
            setPlanOpen(true);
            if (plan?.voiceSummary) {
              speakWithCoordination(plan.voiceSummary, "en-IN");
            }
            break;
          }
          case "navigate_to": {
            const target = places.find((p) => p.name.toLowerCase().includes(a.name.toLowerCase()));
            if (target?.gmapsUrl) {
              window.open(target.gmapsUrl, "_blank");
              toast.message(`Directions to ${target.name}`);
            } else toast.message(`No map fix for “${a.name}” yet.`);
            break;
          }
          case "answer": {
            const p = placesQuery.data;
            if (a.topic === "weather" && p) {
              void weatherQuery.refetch().then(() => {
                const w = weatherQuery.data;
                toast.message(w ? `${w.emoji} ${w.tempC}°C — ${w.label}. Sunset at ${w.sunset}.` : "Weather source is down right now.");
              });
            } else if (a.topic === "price") {
              const avg = places.filter((x) => x.pricePerPerson).reduce((s, x) => s + (x.pricePerPerson ?? 0), 0) / Math.max(places.length, 1);
              toast.message(`Typical spend lands around ₹${Math.round(avg)} per person (category estimates).`);
            } else if (a.topic === "crowd") {
              const crowded = places.filter((x) => x.community.crowdWarning);
              toast.message(crowded.length ? `⚠️ Community flags: ${crowded.slice(0, 3).map((x) => x.name).join(", ")}` : "No strong crowd warnings in the current signal.");
            } else if (a.topic === "best_time") {
              const golden = places.filter((x) => x.goldenHour);
              toast.message(golden.length ? `Golden-hour picks: ${golden.slice(0, 3).map((x) => x.name).join(", ")} — aim for ${weatherQuery.data?.sunset ?? "sunset"}.` : "Early morning and golden hour are the safe bets.");
            }
            break;
          }
          case "adapt_weather": {
            if (!plan) {
              toast.message("No active plan to adapt. Generate a plan first!");
              break;
            }
            const pool = placesQuery.data?.places ?? places;
            const res = adaptPlanForWeather(plan, pool, a.condition ?? "rain");
            setPlan(res.plan);
            setPlanOpen(true);
            toast.success(res.message);
            break;
          }
          case "running_late": {
            if (!plan) {
              toast.message("No active plan to adjust.");
              break;
            }
            const res = trimPlanForLateRunning(plan, 0, a.delayMinutes ?? 60);
            setPlan(res.plan);
            setPlanOpen(true);
            if (res.trimmedStopName) {
              toast.success(`Recovered time by trimming “${res.trimmedStopName}”. Route reslotted!`);
            } else {
              toast.message("Schedule reslotted for delay.");
            }
            break;
          }
          case "twin_simulate": {
            useTwinStore.setState({
              isOpen: true,
              scenario: { precipMm: a.rainMm ?? 25, tempC: 24, windKmh: 15 },
            });
            setPlanOpen(true);
            toast.info(`Opened Digital Twin Simulator with ${a.rainMm ?? 25} mm/hr rain scenario!`);
            break;
          }
          case "add_stop":
          case "remove_stop":
          case "move_stop":
          case "swap_stops":
          case "reorder":
          case "reschedule_day":
            applyStopMutation(a);
            break;
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [places, plan, weatherQuery, placesQuery.data, replan, selectCity, setPlan],
  );

  // ── keyboard shortcuts ────────────────────────────────────────────────────
  useKeyboardShortcuts(
    useMemo(
      () => ({
        onGrid: () => setView("grid"),
        onMap: () => setView("map"),
        onPulse: () => setView("pulse"),
        onPlan: () => setPlanOpen(true),
        onVoice: () => setVoiceOpen((v) => !v),
        onCompare: () => setCompareOpen(true),
        onTheme: () => setTheme(theme === "dark" ? "light" : "dark"),
        onReset: () => {
          setFilters({ ...DEFAULT_FILTERS });
          toast.message("Filters reset");
        },
        onHealth: () => setHealthOpen((v) => !v),
        onHelp: () => setHelpOpen(true),
        onCycle: (dir) => setFocusedIdx((i) => Math.min(Math.max(i + dir, 0), Math.max(filtered.length - 1, 0))),
        onOpenSelected: () => {
          const p = filtered[focusedIdx];
          if (p) setDetail(p);
        },
      }),
      [theme, setTheme, filtered, focusedIdx],
    ),
  );

  const stopsCount = plan?.days.reduce((a, d) => a + d.stops.length, 0) ?? 0;

  return (
    <main className="pb-36 sm:pb-44">
      <ScrollProgress />
      <OfflineBanner />
      {confettiAt && <ConfettiBurst x={confettiAt.x} y={confettiAt.y} />}

      {/* ── Top Navigation Bar ────────────────────────────────────────────── */}
      <Navbar
        currentCity={city}
        cityLabel={placesQuery.data?.cityLabel ?? city}
        onOpenCity={() => setCityOpen(true)}
        onSelectCity={(c, label) => selectCity(c, label)}
        onOpenVoice={() => setVoiceOpen(true)}
        onOpenPlan={() => setPlanOpen(true)}
        onOpenHealth={() => setHealthOpen(true)}
        planStopsCount={stopsCount}
      />

      {/* ── Hero Section with Destination & 1-7 Day Duration Selector ─────── */}
      <ErrorBoundary label="Hero">
        <Hero
          cityLabel={placesQuery.data?.cityLabel ?? city}
          stats={statsQuery.data}
          weather={weatherQuery.data}
          sourcesOk={healthQuery.data?.collectors.filter((c) => c.ok).length ?? 0}
          sourcesTotal={healthQuery.data?.collectors.length ?? 0}
          onOpenCity={() => setCityOpen(true)}
          onOpenPlanner={(days) => {
            setDefaultPlanDays(days || 1);
            setPlanOpen(true);
          }}
          onQuickSearch={(q) => setFilters((f) => ({ ...f, q }))}
        />
      </ErrorBoundary>

      {/* ── Visual Showcase & Travel Philosophy Row ──────────────────────── */}
      <div className="mx-auto max-w-7xl 2xl:max-w-[1600px] px-3 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-5 items-stretch">
          <div className="lg:col-span-1 flex flex-col">
            <TravelQuoteCard
              cityName={placesQuery.data?.cityLabel ?? city}
              className="h-full flex flex-col justify-between"
            />
          </div>
          <div className="lg:col-span-2 2xl:col-span-3">
            <HiddenGemsShowcase
              places={places}
              cityName={placesQuery.data?.cityLabel ?? city}
              onOpenPlace={(e) => setDetail(e)}
              onAddToTrip={(e) => {
                applyStopMutation({ type: "add_stop", name: e.name });
              }}
            />
          </div>
        </div>
      </div>

      {/* ── Main Discovery Stream with Sticky Desktop Companion ───────────── */}
      <div className="mx-auto max-w-7xl 2xl:max-w-[1600px] px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <FilterBar
          city={city}
          cityLabel={placesQuery.data?.cityLabel ?? city}
          filters={filters}
          onFilters={setFilters}
          onOpenCity={() => setCityOpen(true)}
          view={view}
          onViewChange={setView}
          onMicroTrip={() =>
            replan({
              days: 1,
              hoursPerDay: 2,
              strictCategories: false,
              timeMode: "capped",
              persona: "solo",
            })
          }
          onHostExperience={() => setProviderOpen(true)}
        />

        {placesQuery.data?.pending && (
          <div
            className="mt-4 mb-4 sm:mb-5 flex items-center gap-3 clay-raised-sm px-3 sm:px-4 py-2.5 sm:py-3 text-[13px] sm:text-sm text-muted-foreground"
            role="status"
          >
            <span className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            {places.length > 0 ? (
              <span>
                🔍 Live discovery for {city} —{" "}
                <b>
                  {placesQuery.data.collecting?.sourcesDone ?? 0}/{placesQuery.data.collecting?.sourcesTotal ?? 13}
                </b>{" "}
                sources scanned, <b>{places.length}</b> places found so far. New places appear here automatically.
              </span>
            ) : (
              <span>
                First sweep for {city} running — Overpass, Wikipedia, Wikivoyage, Reddit &amp; 9 more open sources.
                First places land in ~15 s, the full uncapped sweep takes a few minutes.
              </span>
            )}
          </div>
        )}

        <div className="w-full flex flex-col lg:flex-row gap-6 lg:gap-8 items-stretch mt-6 sm:mt-8">
          <div className="w-full flex-1 min-w-0">
            <ErrorBoundary label="Place grid">
              {view === "grid" && (
                <>
                  {placesQuery.isLoading ? (
                    <CardSkeletons />
                  ) : placesQuery.isError ? (
                    <div className="clay-raised mx-auto max-w-md p-8 text-center" role="alert">
                      <div className="text-4xl">📡</div>
                      <p className="mt-3 font-bold">{(placesQuery.error as Error).message}</p>
                      <p className="mt-1 text-sm text-muted-foreground">The open APIs degraded. Retry — Roam degrades gracefully, never white-screens.</p>
                      <Button variant="primary" className="mt-4" onClick={() => void placesQuery.refetch()}>
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <>
                      <p className="mb-3 text-[13px] text-muted-foreground" aria-live="polite">
                        {filtered.length} of {places.length} places · sorted by {filters.sort === "smart" ? "community signal" : filters.sort.replaceAll("_", " ")}
                        {placesQuery.data?.degraded && " · ⚠️ some sources are down, results may be thinner"}
                      </p>
                      <PlaceGrid
                        places={filtered}
                        onOpen={(e) => setDetail(e)}
                        cityName={placesQuery.data?.cityLabel ?? city}
                        onScrape={() => void handleTriggerLiveScrape(city)}
                        emptyMessage={
                          placesQuery.data?.pending
                            ? `Scanning live sources for ${city} — first places land here in seconds.`
                            : undefined
                        }
                      />
                      <div className="mt-6">
                        <RecentStrip places={places} onOpen={(e) => setDetail(e)} />
                      </div>
                    </>
                  )}
                </>
              )}

              {view === "map" && (
                <MapView
                  places={filtered}
                  center={{ lat: placesQuery.data?.lat ?? 19, lon: placesQuery.data?.lon ?? 72.8 }}
                  selectedId={detail?.id ?? null}
                  onSelect={(e) => setDetail(e)}
                  planStops={plan?.days.flatMap((d) => d.stops) ?? []}
                  startAnchor={plan?.startAnchor ?? null}
                  fitRouteBounds={!!plan}
                  savedIds={saved}
                />
              )}

              {view === "pulse" && (
                <PulseView
                  stats={statsQuery.data}
                  places={places}
                  onBarClick={(name) => setFilters((f) => ({ ...f, q: name, localLens: true }))}
                  onPieClick={(source) => toast.message(`Filtering by ${source} isn't lossy — search instead: try its places on the grid.`)}
                />
              )}
            </ErrorBoundary>
          </div>

          {/* Sticky Desktop Companion Cockpit */}
          <DesktopCompanion
            city={city}
            cityLabel={placesQuery.data?.cityLabel ?? city}
            places={places}
            savedIds={saved}
            weather={weatherQuery.data}
            plan={plan}
            cityCenter={placesQuery.data ? { lat: placesQuery.data.lat, lon: placesQuery.data.lon } : undefined}
            activeCategory={filters.categories[0] ?? null}
            onOpenPlace={(e) => setDetail(e)}
            onOpenPlan={() => setPlanOpen(true)}
            onOpenMap={() => setView("map")}
            onSelectCategory={(cat) => setFilters((f) => ({ ...f, categories: cat ? [cat] : [] }))}
            onQuickPlan={(days) => {
              setDefaultPlanDays(days);
              setPlanOpen(true);
            }}
            onToggleSave={(id) => toggleSaved(id)}
          />
        </div>

        {/* ── Curated Escapes & Smart Trip Builder Section ───────────────── */}
        <div className="mt-12 sm:mt-16">
          <TravelVibesSection
            cityName={placesQuery.data?.cityLabel ?? city}
            onSelectCategory={(cat) => setFilters((f) => ({ ...f, categories: [cat] }))}
            onOpenPlanner={(days) => {
              setDefaultPlanDays(days || 2);
              setPlanOpen(true);
            }}
            onOpenVoice={() => setVoiceOpen(true)}
            onOpenMap={() => setView("map")}
          />
        </div>

        {/* ── Why Travelers Love Roam / 4-Stat Counter Section ───────────── */}
        <div className="mt-10 sm:mt-14">
          <StatsStorySection
            cityName={placesQuery.data?.cityLabel ?? city}
            stats={statsQuery.data}
            sourcesCount={healthQuery.data?.collectors.length ?? 13}
          />
        </div>

        {/* ── Values & Open Data Trust Section ───────────────────────────── */}
        <div className="mt-10 sm:mt-14">
          <ValuesSection />
        </div>
      </div>

      <Attribution />

      {/* ── Floating Dock (Plan My Day opens Route Builder) ─────────────── */}
      <div className="clay-dock fixed bottom-3 sm:bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-1 sm:py-1.5 no-print safe-bottom">
        <Button
          variant="primary"
          onClick={() => setPlanOpen(true)}
          aria-label="Day plan"
        >
          <CalendarDays size={15} />
          {plan ? "My plan" : "Plan my day"}
          {stopsCount > 0 && <span className="rounded-full bg-black/20 px-1.5 text-[11px] font-bold">{stopsCount}</span>}
        </Button>
        <Button variant="primary" onClick={() => setVoiceOpen(!voiceOpen)} aria-label="Voice assistant (v)" className="animate-orb">
          <Mic size={16} />
        </Button>
        <Button onClick={() => setHealthOpen(true)} aria-label="Source health (H)">
          <Activity size={15} />
        </Button>
        <Button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="Toggle theme (t)">
          {mounted && theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </Button>
        <Button onClick={() => setHelpOpen(true)} aria-label="Keyboard help (?)" className="font-bold">
          ?
        </Button>
      </div>

      {/* ── Overlays & Modals ───────────────────────────────────────────── */}
      <CityDialog open={cityOpen} onClose={() => setCityOpen(false)} onSelect={selectCity} />
      <DetailDialog
        exp={detail}
        open={!!detail}
        onClose={() => setDetail(null)}
        onAddToTrip={(e) => {
          applyStopMutation({ type: "add_stop", name: e.name });
          setDetail(null);
        }}
      />
      <PlanSheet
        open={planOpen}
        onClose={() => setPlanOpen(false)}
        onReplan={(req) => void replan(req)}
        onOpenPlace={(e) => setDetail(e)}
        onViewOnMap={() => setView("map")}
        places={places}
        activeCategories={filters.categories}
        currentCity={city}
        currentCityLabel={placesQuery.data?.cityLabel ?? city}
        cityCenter={
          placesQuery.data ? { lat: placesQuery.data.lat, lon: placesQuery.data.lon } : undefined
        }
        defaultDays={defaultPlanDays}
        onOpenVoice={() => setVoiceOpen(true)}
        onOpenHealth={() => setHealthOpen(true)}
      />
      <CompareSheet open={compareOpen} onClose={() => setCompareOpen(false)} places={places} onOpenPlace={(e) => setDetail(e)} />
      <CompareTray places={places} onOpen={() => setCompareOpen(true)} />
      <VoicePanel
        open={voiceOpen}
        onOpen={() => setVoiceOpen(true)}
        onClose={() => setVoiceOpen(false)}
        runActions={runActions}
        dockLeft={planOpen}
        onReadPlan={() => {
          setVoiceOpen(false);
          setPlanOpen(true);
          if (plan?.voiceSummary) {
            speakWithCoordination(plan.voiceSummary, "en-IN");
          }
        }}
      />
      <HealthDrawer
        open={healthOpen}
        onClose={() => setHealthOpen(false)}
        city={city}
        onScraped={() => void placesQuery.refetch()}
      />
      <ProviderModal
        open={providerOpen}
        onClose={() => setProviderOpen(false)}
        city={city}
        onListingCreated={() => {
          queryClient.invalidateQueries({ queryKey: ["places", city] });
          void placesQuery.refetch();
        }}
      />
      <KeyboardHelp open={helpOpen} onClose={() => setHelpOpen(false)} />

      {/* ── Ambient Indian Radio Player (Keyless Open-Access Stations) ──── */}
      <RadioPlayer cityName={placesQuery.data?.cityLabel ?? city} />

      {/* ── 3D Interactive WebGL Mascot (Roamy) ─────────────────────────── */}
      {mounted && (
        <MascotWidget
          city={placesQuery.data?.cityLabel ?? city}
          onOpenVoice={() => setVoiceOpen(true)}
          onSelectPrompt={(prompt) => {
            setVoiceOpen(true);
            toast.message(`Ask Roamy: "${prompt}"`);
          }}
          isVoiceOpen={voiceOpen}
          isPlanOpen={planOpen}
          stopsCount={stopsCount}
        />
      )}

      {compare.length >= 2 && view !== "grid" && <span className="sr-only">{compare.length} places queued for comparison</span>}
    </main>
  );
}

function ConfettiBurst({ x, y }: { x: number; y: number }) {
  const [pieces] = useState(() =>
    Array.from({ length: 26 }, (_, i) => ({
      angle: (i / 26) * Math.PI * 2,
      dist: 90 + Math.random() * 130,
      spin: 260 + Math.random() * 200,
      color: ["#D96B43", "#7A9A7B", "#D9A441", "#8C5BA8"][i % 4],
    })),
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[80]" aria-hidden>
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute h-2.5 w-2.5 rounded-[3px]"
          style={{ left: x, top: y, background: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          animate={{
            x: Math.cos(p.angle) * p.dist,
            y: Math.sin(p.angle) * p.dist + 60,
            opacity: 0,
            rotate: p.spin,
            scale: 0.5,
          }}
          transition={{ duration: 1.3, ease: "easeOut" }}
        />
      ))}
    </div>
  );
}
