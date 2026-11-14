// ─── Rule-based NLU: transcript → typed Actions (default, offline ladder) ───
import type { Action, Category, Vibe } from "./types";
import { POPULAR_CITIES, geocodeCity } from "./geocode";

interface SessionMemory {
  city?: string;
  lastPlan?: { hoursPerDay: number; days: number; interests?: Category[]; budget?: number; vibe?: Vibe };
  lastFilterCategories?: Category[];
}

const sessions = new Map<string, SessionMemory>();

export function sessionMemory(sessionId: string): SessionMemory {
  let m = sessions.get(sessionId);
  if (!m) {
    m = {};
    sessions.set(sessionId, m);
    if (sessions.size > 500) {
      const first = sessions.keys().next().value;
      if (first) sessions.delete(first);
    }
  }
  return m;
}

const CATEGORY_WORDS: { re: RegExp; cat: Category }[] = [
  { re: /(cafe|coffee|chai|food|eat|restaurant|bakery|street food|breakfast|lunch|dinner|misal|vada|samosa|dessert|sweet)/i, cat: "food" },
  { re: /(fort|palace|museum|temple|heritage|history|historic|culture|cave|monument|art)/i, cat: "culture" },
  { re: /(park|nature|lake|garden|hill|waterfall|sunset|sunrise|outdoor|green)/i, cat: "nature" },
  { re: /(market|bazaar|bazar|shopping|shopping|malls?|souvenir)/i, cat: "market" },
  { re: /(bar|pub|drinks|nightlife|brewery|club)/i, cat: "nightlife" },
  { re: /(adventure|trek|trail|hike|kayak|outdoor adventure)/i, cat: "adventure" },
  { re: /(workshop|class|pottery|craft|learn)/i, cat: "workshop" },
  { re: /(hidden gem|offbeat|secret|lesser known|undiscovered)/i, cat: "hidden_gem" },
];

function extractCategories(t: string): Category[] {
  const out: Category[] = [];
  for (const { re, cat } of CATEGORY_WORDS) if (re.test(t) && !out.includes(cat)) out.push(cat);
  return out;
}

function extractBudget(t: string): number | undefined {
  const m = t.match(/(?:under|below|less than|max(?:imum)?|upto|up to|within|budget of|budget)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)(k|\s*thousand)?/i)
    ?? t.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)(k)?/i);
  if (!m || !m[1]) return undefined;
  let n = Number(m[1].replace(/,/g, ""));
  if (m[2] || /thousand/i.test(t)) n *= 1000;
  return Number.isFinite(n) && n > 0 && n <= 100000 ? Math.round(n) : undefined;
}

function extractDays(t: string): number | undefined {
  const word: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, "half": 1 };
  const m = t.match(/\b(one|two|three|four|five|(\d+)(?:\.\d+)?)\s*(?:full\s*)?days?\b/i);
  if (!m) return undefined;
  return m[2] ? Number(m[2]) : (word[m[1].toLowerCase()] ?? undefined);
}

function extractHours(t: string): number | undefined {
  const m = t.match(/\b(\d{1,2})(?:\.\d+)?\s*(?:hours|hrs|hr)\b/i);
  return m ? Math.min(Math.max(Number(m[1]), 2), 15) : undefined;
}

function extractTimeOfDay(t: string): string | undefined {
  if (/morning|breakfast|early/i.test(t)) return "morning";
  if (/afternoon|noon|midday|lunch/i.test(t)) return "afternoon";
  if (/evening|golden hour|sunset/i.test(t)) return "evening";
  if (/night|late/i.test(t)) return "night";
  return undefined;
}

function extractVibe(t: string): Vibe | undefined {
  if (/chill|relax|slow|easy/i.test(t)) return "chill";
  if (/pack|see everything|full day|maximi/i.test(t)) return "packed";
  if (/foodie|food tour|eat/i.test(t)) return "foodie";
  if (/heritage|history|culture/i.test(t)) return "heritage";
  return undefined;
}

const NON_CITY_WORDS = new Set([
  "like", "about", "around", "just", "only", "some", "any", "my", "our", "me", "us", "him", "her", "them",
  "this", "that", "these", "those", "here", "there", "now", "then", "soon", "later", "first", "second",
  "free", "fun", "good", "great", "more", "less", "much", "many", "all", "each", "every",
  "breakfast", "lunch", "dinner", "brunch", "snacks", "tea", "chai", "coffee", "food", "drinks",
  "morning", "afternoon", "evening", "night", "noon", "midday", "sunset", "sunrise",
  "day", "days", "hour", "hours", "hrs", "hr", "min", "mins", "minute", "minutes", "max", "maximum",
  "time", "trip", "plan", "itinerary", "places", "place", "spots", "spot", "things", "thing",
  "walk", "drive", "ride", "trek", "hike", "roam", "travel", "visit", "see", "explore",
  "today", "tomorrow", "tonight", "weekend", "work", "school", "home", "hotel", "stay",
  "sure", "ok", "okay", "yes", "yeah", "no", "nah", "nope", "please", "thanks", "thank",
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"
]);

export interface TimeWindow {
  startHour?: number;
  endHour?: number;
  totalHours?: number;
}

export function extractTimeWindow(t: string): TimeWindow {
  const parseH = (str: string, isMorning?: boolean, isEvening?: boolean): number | undefined => {
    const m = str.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (!m) return undefined;
    let h = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) / 60 : 0;
    const mer = m[3]?.toLowerCase();
    if (mer === "pm" && h < 12) h += 12;
    if (mer === "am" && h === 12) h = 0;
    if (!mer) {
      if (isEvening && h < 12) h += 12;
      else if (!isMorning && h >= 1 && h <= 6) h += 12;
    }
    return Math.min(Math.max(h + min, 0), 24);
  };

  let startHour: number | undefined;
  let endHour: number | undefined;

  const rangeM = t.match(/(?:from|starting\s+(?:from|at)?)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:in the morning|am)?.*?\b(?:to|till|until)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:in the afternoon|in the evening|pm)?/i);
  if (rangeM) {
    startHour = parseH(rangeM[1], /morning/i.test(t));
    endHour = parseH(rangeM[2], false, /afternoon|evening|night/i.test(t));
  } else {
    const startM = t.match(/(?:starting|starting\s+from|starting\s+at|from)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:in the morning)?/i);
    if (startM) startHour = parseH(startM[1], /morning/i.test(t));
    const endM = t.match(/(?:till|until|up to|to)\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:in the afternoon|in the evening)?/i);
    if (endM) endHour = parseH(endM[1], false, /afternoon|evening/i.test(t));
  }

  let totalHours: number | undefined;
  if (startHour !== undefined && endHour !== undefined) {
    totalHours = Math.max(1, Math.min(15, Number((endHour - startHour).toFixed(1))));
  }
  return { startHour, endHour, totalHours };
}

/** Find a city mentioned in the transcript: known list first, then "in X" pattern, then geocoders. */
export async function extractCity(t: string): Promise<string | undefined> {
  for (const c of POPULAR_CITIES) {
    if (new RegExp(`\\b${c.city.replace(/\s/g, "\\s")}\\b`, "i").test(t)) return c.city;
  }
  const m =
    t.match(/\b(?:in|to|at|near|around)\s+((?:[A-Z][a-z'’]+(?:\s+[A-Z][a-z'’]+)?)|(?:[a-z][a-z'’]+(?:\s+[a-z][a-z'’]+)?))\b/) ??
    t.match(/^(?:plan|show|find|go)\s+(?:me\s+)?(?:a\s+)?(?:trip|places|things)?.*?\b([A-Z][a-z'’]+(?:\s+[A-Z][a-z'’]+)?)\b/);
  const candidate = m?.[1];
  if (!candidate) return undefined;
  const cleaned = candidate
    .replace(/\b(a|an|the|trip|day|plan|places?|food|tour|today|tomorrow|morning|evening|india)\b/gi, "")
    .trim()
    .toLowerCase();
  if (cleaned.length < 3 || NON_CITY_WORDS.has(cleaned) || /day|trip|places?|food|things|hours?/i.test(cleaned)) return undefined;
  const geo = await geocodeCity(cleaned);
  if (!geo?.city || NON_CITY_WORDS.has(geo.city.toLowerCase())) return undefined;
  return geo.city;
}

function ordinalIndex(t: string): number | undefined {
  const words: Record<string, number> = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6 };
  const m = t.match(/\b(first|second|third|fourth|fifth|sixth|(\d+)(?:st|nd|rd|th)?)\b/i);
  if (!m) return undefined;
  return m[2] ? Number(m[2]) : (words[m[1].toLowerCase()] ?? undefined);
}

export interface NluResult {
  actions: Action[];
  reply: string;
}

export async function parseTranscript(transcript: string, sessionId: string): Promise<NluResult> {
  const t = transcript.trim();
  const low = t.toLowerCase();
  const mem = sessionMemory(sessionId);
  const actions: Action[] = [];
  const replyParts: string[] = [];
  const continueLast = /^(and\s|also\s|then\s)/i.test(t) || /make it|change it|instead/i.test(low);

  // 1. explicit city
  const city = await extractCity(t);
  if (city && city !== mem.city) {
    mem.city = city;
    actions.push({ type: "set_city", city });
    replyParts.push(`Switching to ${city}.`);
  }

  const cats = extractCategories(low);
  const budget = extractBudget(low);
  const timeOfDay = extractTimeOfDay(low);
  const days = extractDays(low);
  const hours = extractHours(low);

  const timeWin = extractTimeWindow(t);
  const hasStrictTime = timeWin.startHour !== undefined || timeWin.endHour !== undefined || /max|limit|only/i.test(low);

  // 2. plan intent
  if (/\b(plan|create|make|build|suggest|show me|give me|i want)\b.*\b(trip|plan|itinerary|day|days)\b/i.test(low) || (/\bplan\b/i.test(low) && /\bfor\b|\bin\b/i.test(low))) {
    const base = mem.lastPlan ?? { hoursPerDay: 8, days: 1 };
    const effectiveHours = timeWin.totalHours ?? hours ?? base.hoursPerDay;
    const planIntent = {
      hoursPerDay: effectiveHours,
      days: days ?? (continueLast ? base.days : 1),
      interests: cats.length ? cats : base.interests,
      budget: budget ?? base.budget,
      vibe: extractVibe(low) ?? base.vibe,
      startHour: timeWin.startHour,
      endHour: timeWin.endHour,
      timeMode: hasStrictTime ? ("capped" as const) : undefined,
      includeDinner: timeWin.endHour && timeWin.endHour <= 16 ? false : undefined,
    };
    mem.lastPlan = planIntent;
    actions.push({
      type: "plan_trip",
      hoursPerDay: planIntent.hoursPerDay,
      days: planIntent.days,
      interests: planIntent.interests,
      budget: planIntent.budget,
      vibe: planIntent.vibe,
      startHour: planIntent.startHour,
      endHour: planIntent.endHour,
      timeMode: planIntent.timeMode,
      includeDinner: planIntent.includeDinner,
    });
    replyParts.push(
      `Planning ${planIntent.days} day${planIntent.days > 1 ? "s" : ""} (${planIntent.hoursPerDay} h/day)${planIntent.interests?.length ? ` focused on ${planIntent.interests.join(", ").replaceAll("_", " ")}` : ""}${planIntent.budget ? ` under ₹${planIntent.budget}` : ""} in ${mem.city ?? "your city"}.`,
    );
  } else if (!/\b(?:move|shift|relocate|add|include|remove|drop|delete|take out|swap|replace|reorder)\b/i.test(low) && (cats.length || budget !== undefined || timeOfDay)) {
    const filters: { categories?: Category[]; budget?: number; timeOfDay?: string; openNow?: boolean; hiddenGem?: boolean } = {};
    if (cats.length) {
      filters.categories = cats;
      mem.lastFilterCategories = cats;
    } else if (continueLast && mem.lastFilterCategories) filters.categories = mem.lastFilterCategories;
    if (budget !== undefined) filters.budget = budget;
    if (timeOfDay) filters.timeOfDay = timeOfDay;
    if (/open now|open right now/i.test(low)) filters.openNow = true;
    if (/hidden gem|offbeat|secret/i.test(low)) filters.hiddenGem = true;
    if (Object.keys(filters).length) {
      actions.push({ type: "apply_filters", ...filters });
      replyParts.push("Filters applied.");
    }
  }

  // 3. stops (handles single and compound multi-intent commands like 'add X and swap Y with Z')
  const clauses = t
    .split(/\s+(?:and\s+also|and\s+then|and)\s+|\s*,\s*and\s+|\s*;\s*/i)
    .map((c) => c.trim())
    .filter(Boolean);

  for (const clause of clauses) {
    const lowClause = clause.toLowerCase();

    // Reschedule / cap a specific day
    const reschedM = clause.match(
      /\b(?:reschedule|shorten|adjust|cap|limit|fit|roam for|only roam|travel for)\b.*?\b(?:day\s*(\d+)|only the day\s*(\d+)|day\s*(one|two|three|four|five))\b.*?\b(?:for|to|only|max|maximum)?\s*(\d+(?:\.\d+)?)\s*(?:hours|hrs|hr)\b/i
    ) ?? clause.match(
      /\b(?:day\s*(\d+)|day\s*(one|two|three|four|five))\b.*?\b(?:only\s+roam|roam\s+for|limit|cap|max|maximum)\s*(?:for\s+like|for\s+about|for)?\s*(\d+(?:\.\d+)?)\s*(?:hours|hrs|hr)\b/i
    ) ?? clause.match(
      /\b(?:reschedule|reschedule\s+only)\s+(?:the\s+)?day\s*(\d+)\b/i
    );

    if (reschedM) {
      const dayWordMap: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };
      const rawDay = reschedM[1] || reschedM[2] || (reschedM[3] ? dayWordMap[reschedM[3].toLowerCase()] : undefined);
      const targetDay = rawDay ? Number(rawDay) : 1;
      const hoursMatch = clause.match(/(\d+(?:\.\d+)?)\s*(?:hours|hrs|hr)/i);
      const maxHours = hoursMatch ? Number(hoursMatch[1]) : (hours ?? 6);
      const timeW = extractTimeWindow(clause);

      actions.push({
        type: "reschedule_day",
        day: targetDay,
        maxHours,
        startHour: timeW.startHour,
        endHour: timeW.endHour,
      });
      replyParts.push(`Rescheduling Day ${targetDay} to fit within ${maxHours} hours max.`);
      continue;
    }
    const moveM = clause.match(
      /\b(?:move|shift|relocate|transfer)\s+(?:the\s+)?(.+?)\s+to\s+day\s*(\d+)(?:\s+(?:in\s+the\s+)?(morning|afternoon|evening))?/i,
    );
    if (moveM) {
      const rawName = moveM[1].replace(/^(a|an|the)\s+/i, "").replace(/[.!?]+$/, "").trim();
      const toDay = parseInt(moveM[2], 10);
      const slot = moveM[3]?.toLowerCase() as "morning" | "afternoon" | "evening" | undefined;
      if (rawName && !isNaN(toDay)) {
        actions.push({
          type: "move_stop",
          name: rawName,
          toDay,
          slot,
        });
        const slotText = slot ? ` in the ${slot}` : "";
        replyParts.push(`Moving ${rawName} to Day ${toDay}${slotText}.`);
        continue;
      }
    }

    const swapStopsM = clause.match(
      /\b(?:swap|replace)\s+(?:the\s+)?(.+?)(?:\s+(?:in|from)\s+day\s*(\d+))?\s+(?:with|for|and)\s+(?:the\s+)?(.+?)(?:\s+(?:in|from)\s+day\s*(\d+))?(?:$|\s*[,.!?])/i,
    );
    if (swapStopsM && !swapStopsM[1].match(/^(first|second|third|fourth|fifth|\d+)$/i)) {
      const rawA = swapStopsM[1].replace(/^(a|an|the)\s+/i, "").replace(/[.!?]+$/, "").trim();
      const dayA = swapStopsM[2] ? parseInt(swapStopsM[2], 10) : undefined;
      const rawB = swapStopsM[3].replace(/^(a|an|the)\s+/i, "").replace(/[.!?]+$/, "").trim();
      const dayB = swapStopsM[4] ? parseInt(swapStopsM[4], 10) : undefined;
      if (rawA && rawB) {
        actions.push({ type: "swap_stops", stopA: rawA, dayA, stopB: rawB, dayB });
        const dayAstr = dayA ? ` in Day ${dayA}` : "";
        const dayBstr = dayB ? ` in Day ${dayB}` : "";
        replyParts.push(`Swapping ${rawA}${dayAstr} with ${rawB}${dayBstr}.`);
        continue;
      }
    }

    const addM = clause.match(
      /\b(?:add|include|put)\s+(?:a\s+stop\s+(?:at|for)\s+)?(.+?)(?:\s+(?:in|to|on)\s+(?:the\s+|my\s+|our\s+)?(?:plan|trip|route|itinerary|day\s*(\d+)))?(?:\s+(?:in\s+the\s+)?(morning|afternoon|evening))?(?:$|\s*[,.!?])/i,
    );
    if (addM && !/filter|category/i.test(lowClause)) {
      let rawName = addM[1].replace(/^(a|an|the)\s+/i, "").replace(/[.!?]+$/, "").trim();
      rawName = rawName
        .replace(/\s+(?:to|in|on)\s+(?:the\s+|my\s+|our\s+)?(?:plan|trip|route|itinerary).*$/i, "")
        .trim();
      const day = addM[2] ? parseInt(addM[2], 10) : 1;
      let slot = addM[3]?.toLowerCase() as "morning" | "afternoon" | "evening" | undefined;
      if (!slot) {
        if (/morning|breakfast/i.test(rawName)) slot = "morning";
        else if (/afternoon|lunch/i.test(rawName)) slot = "afternoon";
        else if (/evening|dinner/i.test(rawName)) slot = "evening";
      }
      if (rawName.length > 1) {
        actions.push({ type: "add_stop", name: rawName, day, slot });
        const dayStr = ` to Day ${day}`;
        const slotStr = slot ? ` (${slot})` : "";
        replyParts.push(`Adding ${rawName}${dayStr}${slotStr}.`);
        continue;
      }
    }

    const rmM = clause.match(
      /\b(?:remove|drop|skip|delete|take out)\s+(?:the\s+)?(.+?)(?:\s+from\s+(?:the\s+)?(?:plan|trip|day\s*(\d+)))?(?:$|\s*[,.!?])/i,
    );
    if (rmM) {
      const rawName = rmM[1].replace(/^(a|an|the)\s+/i, "").replace(/[.!?]+$/, "").trim();
      const day = rmM[2] ? parseInt(rmM[2], 10) : undefined;
      actions.push({ type: "remove_stop", name: rawName, day });
      const dayStr = day ? ` from Day ${day}` : "";
      replyParts.push(`Removing ${rawName}${dayStr}.`);
      continue;
    }
  }

  const swapM = low.match(
    /\b(?:swap|reorder)\b.*\b(first|second|third|fourth|fifth|(\d+))\b.*\b(?:to|with|after)\b.*\b(first|second|third|fourth|fifth|(\d+))\b/i,
  );
  if (swapM && actions.length === 0) {
    const from = (ordinalIndex(`${swapM[1]}`) ?? 1) - 1;
    const to = (ordinalIndex(`${swapM[3]}`) ?? 2) - 1;
    actions.push({ type: "reorder", from, to });
    replyParts.push(`Reordered the plan.`);
  }

  // 4. misc intents
  if (/surprise|random|anything good|you pick/i.test(low)) {
    actions.push({ type: "surprise_me" });
    replyParts.push("Rolling the dice on a hidden gem…");
  }
  const cmpM = low.match(/\bcompare\b\s+(?:between\s+)?(.+?)\s+(?:and|vs\.?|versus)\s+(.+)$/i);
  if (cmpM) {
    const names = [cmpM[1].trim(), cmpM[2].replace(/[.?]+$/, "").trim()].map((s) => s.replace(/^(the)\s+/i, ""));
    actions.push({ type: "compare", names });
    replyParts.push(`Comparing ${names.join(" and ")}.`);
  }
  if (/read (my |the )?(plan|day)|read it out|read aloud|say (my|the) plan/i.test(low)) {
    actions.push({ type: "read_day_plan" });
    replyParts.push("Reading your plan aloud.");
  }
  const navM = low.match(/\b(?:navigate to|directions to|take me to|route to|how do i get to)\s+(?:the\s+)?(.+)$/i);
  if (navM) {
    actions.push({ type: "navigate_to", name: navM[1].replace(/[.!?]+$/, "").trim() });
    replyParts.push("Opening directions.");
  }
  if (/\b(?:what if it rains|simulate rain|weather simulation|digital twin|twin simulate)\b/i.test(low)) {
    actions.push({ type: "twin_simulate", rainMm: 25, condition: "rain" });
    replyParts.push("Launching Digital Twin simulation with rain scenario.");
  } else if (/weather|rain|hot|cold|temperature/i.test(low)) {
    actions.push({ type: "answer", topic: "weather" });
    replyParts.push("Checking the sky for you.");
  } else if (/best time|when should|golden hour/i.test(low)) {
    actions.push({ type: "answer", topic: "best_time", about: city });
    replyParts.push("Let me tell you the best time to go.");
  } else if (/price|cost|expensive|budget for/i.test(low) && !budget) {
    actions.push({ type: "answer", topic: "price", about: city });
    replyParts.push("Estimating typical prices.");
  } else if (/crowd|busy|queue|packed\b/i.test(low)) {
    actions.push({ type: "answer", topic: "crowd", about: city });
    replyParts.push("Checking the crowd pulse.");
  }

  if (actions.length === 0) {
    return {
      actions: [],
      reply:
        `I heard: “${t}”. Try things like “plan a one-day food trip in Kalyan under ₹500”, “make it two days”, “surprise me”, “compare Cafe X and Cafe Y”, or “what's the weather”.`,
    };
  }
  return { actions, reply: replyParts.join(" ") };
}
