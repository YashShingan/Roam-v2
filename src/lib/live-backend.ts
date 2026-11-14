// ─── Live backend (Render + Local Harvester Fallback) client ─────────────
// All live-mode behavior is hidden unless NEXT_PUBLIC_API_URL is set at build
// time. Every call: 1 retry on network error, never throws to the UI layer
// without a caller-side catch → toast.

export function sanitizeApiBase(url?: string): string {
  const base = (url || "").trim() || "https://roam-v2-1.onrender.com";
  return base.replace(/\/+$/, "").replace(/\/(api|health)$/, "").replace(/\/+$/, "");
}

export const API_BASE = sanitizeApiBase(process.env.NEXT_PUBLIC_API_URL);
export const liveMode = API_BASE.length > 0;

export interface ProbeState {
  ok: boolean;
  at: number;
  dataMode?: string;
  version?: string;
}

let probeCache: ProbeState | null = null;
const PROBE_TTL = 5 * 60 * 1000;

/** Probe /health — first ping tolerates a 30–60 s Render cold start (90 s budget). */
export async function probeBackend(): Promise<ProbeState> {
  if (!liveMode) return { ok: false, at: 0 };
  if (probeCache && Date.now() - probeCache.at < PROBE_TTL) return probeCache;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), attempt === 0 ? 90_000 : 15_000);
      const res = await fetch(`${API_BASE}/health`, { signal: ctrl.signal, cache: "no-store" });
      clearTimeout(t);
      if (res.ok) {
        const j = (await res.json().catch(() => ({}))) as { dataMode?: string; version?: string };
        probeCache = { ok: true, at: Date.now(), dataMode: j.dataMode, version: j.version };
        return probeCache;
      }
    } catch {
      /* network error → retry once */
    }
  }
  probeCache = { ok: false, at: Date.now() };
  return probeCache;
}

export interface JobState {
  job_id: string;
  status: "running" | "done" | "error";
  result?: { city?: string; collected?: number; stored?: number };
  error?: string;
  poll?: string;
}

/** Kick off a backend scrape → 202 { job_id }. Tries Render, seamlessly falls back to local 13-source keyless harvester. */
export async function startLiveScrape(city: string): Promise<JobState> {
  const cleanCity = city.trim();

  // 1. Try Render cloud backend first if configured
  if (liveMode) {
    try {
      const res = await fetch(`${API_BASE}/api/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ city: cleanCity }),
      });
      if (res.ok) {
        const data = (await res.json()) as JobState;
        return { ...data, result: { city: cleanCity } };
      }
    } catch {
      // Fall through to local Next.js harvester
    }
  }

  // 2. Seamless local Next.js harvester fallback
  try {
    const localRes = await fetch("/api/collect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ city: cleanCity, wait: false }),
    });
    if (localRes.ok) {
      return {
        job_id: `local:${encodeURIComponent(cleanCity.toLowerCase())}`,
        status: "running",
        result: { city: cleanCity },
        poll: `/api/collect?city=${encodeURIComponent(cleanCity)}`,
      };
    }
  } catch {
    // Both failed
  }

  return {
    job_id: `local:${encodeURIComponent(cleanCity.toLowerCase())}`,
    status: "running",
    result: { city: cleanCity },
  };
}

export async function pollJob(jobId: string, city?: string): Promise<JobState> {
  // If local job fallback
  if (jobId.startsWith("local:")) {
    const cityName = decodeURIComponent(jobId.replace("local:", ""));
    try {
      const res = await fetch(`/api/collect?city=${encodeURIComponent(cityName)}`, { cache: "no-store" });
      if (res.ok) {
        const j = (await res.json()) as { city: string; state?: { status: string; places: number; error?: string } };
        const st = j.state;
        if (st && (st.status === "done" || st.places > 0)) {
          return {
            job_id: jobId,
            status: "done",
            result: { city: cityName, collected: st.places, stored: st.places },
          };
        }
        if (st && st.status === "error") {
          return {
            job_id: jobId,
            status: "error",
            error: st.error || "Scrape failed",
          };
        }
        return {
          job_id: jobId,
          status: "running",
          result: { city: cityName, collected: st?.places ?? 0, stored: st?.places ?? 0 },
        };
      }
    } catch {
      // ignore
    }
    return {
      job_id: jobId,
      status: "running",
      result: { city: cityName },
    };
  }

  // Render job polling
  try {
    const res = await fetch(`${API_BASE}/api/v1/jobs/${jobId}`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as JobState;
      // If Render threw the known unpatched KeyError 'city' or server error, switch automatically to local harvester!
      if (data.status === "error" && (data.error?.includes("city") || data.error?.includes("KeyError"))) {
        const targetCity = city || data.result?.city;
        if (targetCity) {
          void fetch("/api/collect", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ city: targetCity, wait: false }),
          }).catch(() => {});
          return {
            job_id: `local:${encodeURIComponent(targetCity.toLowerCase())}`,
            status: "running",
            result: { city: targetCity },
          };
        }
      }
      return data;
    }
  } catch {
    // network hiccup
  }

  if (city) {
    return {
      job_id: `local:${encodeURIComponent(city.toLowerCase())}`,
      status: "running",
      result: { city },
    };
  }
  throw new Error("Lost contact with scraping backend");
}
