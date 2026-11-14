import { NextResponse } from "next/server";
import { z } from "zod";
import { parseTranscript, sessionMemory, extractTimeWindow } from "@/lib/nlu";
import { loadPlacesForCity } from "@/lib/db";
import type { Action, AssistantResponse, Category } from "@/lib/types";

export const dynamic = "force-dynamic";

const Body = z.object({
  transcript: z.string().min(1).max(1000),
  sessionId: z.string().min(1).max(80),
  city: z.string().optional(),
  nlu: z.enum(["rules", "ollama", "groq", "openrouter"]).optional().default("rules"),
  currentItinerary: z
    .array(
      z.object({
        day: z.number(),
        stops: z.array(
          z.object({
            name: z.string(),
            category: z.string().optional(),
            timeOfDay: z.string().optional(),
            slotStart: z.string().optional(),
            slotEnd: z.string().optional(),
          }),
        ),
      }),
    )
    .optional(),
});

const ActionSchema: z.ZodType<Action> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("set_city"), city: z.string().min(1) }),
  z.object({
    type: z.literal("apply_filters"),
    categories: z.array(z.string()).optional(),
    budget: z.number().optional(),
    timeOfDay: z.string().optional(),
    openNow: z.boolean().optional(),
    hiddenGem: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("plan_trip"),
    hoursPerDay: z.number().min(2).max(15),
    days: z.number().min(1).max(7),
    city: z.string().optional(),
    interests: z.array(z.string()).optional(),
    budget: z.number().optional(),
    vibe: z.enum(["chill", "packed", "foodie", "heritage"]).optional(),
    includeBreakfast: z.boolean().optional(),
    includeLunch: z.boolean().optional(),
    includeDinner: z.boolean().optional(),
    persona: z.enum(["solo", "couple", "family", "group"]).optional(),
    startAnchor: z
      .object({
        type: z.enum(["city", "gps", "place"]),
        label: z.string(),
        lat: z.number().optional(),
        lon: z.number().optional(),
        placeId: z.string().optional(),
      })
      .optional(),
    timeMode: z.enum(["recommended", "capped"]).optional(),
    startHour: z.number().optional(),
    endHour: z.number().optional(),
  }),
  z.object({
    type: z.literal("add_stop"),
    name: z.string().min(1),
    day: z.number().optional(),
    slot: z.enum(["morning", "afternoon", "evening"]).optional(),
  }),
  z.object({
    type: z.literal("remove_stop"),
    name: z.string().min(1),
    day: z.number().optional(),
  }),
  z.object({
    type: z.literal("move_stop"),
    name: z.string().min(1),
    fromDay: z.number().optional(),
    toDay: z.number(),
    slot: z.enum(["morning", "afternoon", "evening"]).optional(),
  }),
  z.object({
    type: z.literal("swap_stops"),
    stopA: z.string().min(1),
    dayA: z.number().optional(),
    stopB: z.string().min(1),
    dayB: z.number().optional(),
  }),
  z.object({ type: z.literal("reorder"), from: z.number(), to: z.number() }),
  z.object({ type: z.literal("surprise_me") }),
  z.object({ type: z.literal("compare"), names: z.array(z.string()).min(2).max(3) }),
  z.object({ type: z.literal("read_day_plan") }),
  z.object({ type: z.literal("navigate_to"), name: z.string().min(1) }),
  z.object({ type: z.literal("adapt_weather"), condition: z.enum(["rain", "heat"]) }),
  z.object({ type: z.literal("running_late"), delayMinutes: z.number().optional() }),
  z.object({ type: z.literal("reschedule_day"), day: z.number().min(1).max(7), maxHours: z.number().min(1).max(15), startHour: z.number().optional(), endHour: z.number().optional() }),
  z.object({
    type: z.literal("twin_simulate"),
    rainMm: z.number().optional(),
    condition: z.string().optional(),
  }),
  z.object({
    type: z.literal("answer"),
    topic: z.enum(["weather", "best_time", "price", "crowd"]),
    about: z.string().optional(),
  }),
]) as unknown as z.ZodType<Action>;

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OLLAMA_URL = process.env.OLLAMA_URL ?? process.env.NEXT_PUBLIC_OLLAMA_URL;

const AGENT_TOOLS = [
  {
    type: "function",
    function: {
      name: "plan_trip",
      description: "Plan a complete multi-stop or multi-day trip itinerary with optimal route, meals, and budget.",
      parameters: {
        type: "object",
        properties: {
          city: { type: ["string", "null"], description: "City or destination name, e.g. Pune, Kalyan, Mumbai, Jaipur, Badlapur" },
          days: { type: "integer", minimum: 1, maximum: 7, description: "Number of trip days (default 1)" },
          hoursPerDay: { type: ["number", "null"], minimum: 2, maximum: 15, description: "Hours per day (default 8)" },
          interests: {
            type: ["array", "null"],
            items: { type: "string" },
            description: "Category interests to prioritize"
          },
          budget: { type: ["number", "null"], description: "Total budget limit in INR (₹)" },
          vibe: { type: ["string", "null"], description: "Vibe preference (chill, packed, foodie, heritage)" },
          startAnchorLabel: { type: ["string", "null"], description: "Specific starting landmark or area, e.g. 'Swargate', 'Pune Station', 'FC Road'" },
          includeBreakfast: { type: ["boolean", "null"], description: "Whether to slot an authentic breakfast stop (~8:30 AM)" },
          includeLunch: { type: ["boolean", "null"], description: "Whether to slot a local lunch stop (~1:00 PM)" },
          includeDinner: { type: ["boolean", "null"], description: "Whether to slot a dinner stop (~8:00 PM)" },
          persona: { type: ["string", "null"], description: "Traveler persona: solo, couple, family, group" },
          timeMode: { type: ["string", "null"], description: "Use 'capped' whenever the user specifies strict time limits, max hours, or start/end times ('till 3pm', 'from 9am to 3pm', 'max 6 hours'). Use 'recommended' for open exploration." },
          startHour: { type: ["number", "null"], description: "Start time hour in 24h format (e.g. 9 for 9 AM, 9.5 for 9:30 AM)" },
          endHour: { type: ["number", "null"], description: "End time hour in 24h format (e.g. 15 for 3 PM, 17 for 5 PM)" }
        },
        required: ["days"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "mutate_itinerary",
      description: "Modify the current itinerary: move a stop to another day or time slot, swap two stops across or within days, add a stop, remove a stop, adapt for weather, or adjust for delays.",
      parameters: {
        type: "object",
        properties: {
          action: {
            type: "string",
            enum: ["add_stop", "remove_stop", "move_stop", "swap_stops", "reschedule_day", "adapt_weather", "running_late", "twin_simulate"],
            description: "Action type: 'swap_stops' to exchange two stops, 'move_stop' to relocate an existing stop, 'add_stop' to add a place, 'remove_stop' to delete, 'twin_simulate' to run what-if weather simulation."
          },
          stopName: { type: ["string", "null"], description: "Name of the place to add, remove, or move" },
          fromDay: { type: ["integer", "null"], minimum: 1, maximum: 7, description: "Source day number (1-indexed) if moving" },
          targetDay: { type: ["integer", "null"], minimum: 1, maximum: 7, description: "Target day number (1-indexed) to move or add the stop to (e.g. 2 for Day 2)" },
          targetSlot: {
            type: ["string", "null"],
            description: "Time of day slot: 'morning' (starts 8am-11am), 'afternoon' (12pm-4pm), 'evening' (5pm-9pm)"
          },
          stopA: { type: ["string", "null"], description: "First stop name if action is swap_stops" },
          dayA: { type: ["integer", "null"], minimum: 1, maximum: 7, description: "Day number of first stop if action is swap_stops" },
          stopB: { type: ["string", "null"], description: "Second stop name if action is swap_stops" },
          dayB: { type: ["integer", "null"], minimum: 1, maximum: 7, description: "Day number of second stop if action is swap_stops" },
          condition: { type: ["string", "null"], description: "Weather condition to adapt for" },
          delayMinutes: { type: ["integer", "null"], description: "Minutes running late to catch up (default 60)" },
          rainMm: { type: ["integer", "null"], description: "Rain intensity in mm/hr for what-if digital twin simulation (e.g. 25)" },
          maxHours: { type: ["number", "null"], description: "Maximum hours limit for the day when action is reschedule_day (e.g. 6)" }
        },
        required: ["action"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "apply_filters",
      description: "Filter places shown on the map or exploration grid.",
      parameters: {
        type: "object",
        properties: {
          categories: { type: "array", items: { type: "string" } },
          budget: { type: "number" },
          openNow: { type: "boolean" },
          hiddenGem: { type: "boolean" }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "set_city",
      description: "Switch the active explorer city without immediately replanning the entire trip.",
      parameters: {
        type: "object",
        properties: {
          city: { type: "string", description: "Name of the destination city" }
        },
        required: ["city"]
      }
    }
  },
  {
    type: "function",
    function: {
      name: "surprise_me",
      description: "Pick a secret local hidden gem in the current city."
    }
  },
  {
    type: "function",
    function: {
      name: "read_day_plan",
      description: "Read aloud the current day's itinerary plan."
    }
  }
];

interface ItineraryStopContext {
  name: string;
  category?: string;
  timeOfDay?: string;
  slotStart?: string;
  slotEnd?: string;
}

interface ItineraryDayContext {
  day: number;
  stops: ItineraryStopContext[];
}

async function callAgentLLM(
  transcript: string,
  city?: string,
  currentItinerary?: ItineraryDayContext[],
): Promise<{ actions: Action[]; reply: string; nlu: "groq" | "openrouter" } | null> {
  const isGroq = !!GROQ_API_KEY;
  const isOR = !isGroq && !!OPENROUTER_API_KEY;
  if (!isGroq && !isOR) return null;

  const endpoint = isGroq
    ? "https://api.groq.com/openai/v1/chat/completions"
    : "https://openrouter.ai/api/v1/chat/completions";

  const authHeader = isGroq ? `Bearer ${GROQ_API_KEY}` : `Bearer ${OPENROUTER_API_KEY}`;
  const modelsToTry = isGroq
    ? ([process.env.GROQ_MODEL, "openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"].filter(Boolean) as string[])
    : [process.env.OPENROUTER_MODEL || "meta-llama/llama-3.3-70b-instruct:free"];

  let itineraryContext = "";
  if (currentItinerary && currentItinerary.length > 0) {
    itineraryContext =
      "\n\nCURRENT ACTIVE ITINERARY IN ROAM:\n" +
      currentItinerary
        .map(
          (d) =>
            `Day ${d.day}:\n` +
            (d.stops.length > 0
              ? d.stops
                  .map(
                    (s) =>
                      `  - "${s.name}" (Role/Category: ${s.timeOfDay || s.category || "stop"}, Scheduled: ${s.slotStart || "unslotted"}-${s.slotEnd || ""})`,
                  )
                  .join("\n")
              : "  (Empty day)"),
        )
        .join("\n");
  }

  const systemMsg = `You are Roam's expert AI travel agent for Indian destinations and local experiences.
Current active city context: ${city || "Pune"}.${itineraryContext}
The user will speak or type natural travel requests in English, Hinglish, or casual phrasing.
Always decide the appropriate tool call(s) and provide a warm, concise, natural verbal reply acknowledging what you are doing (e.g., "Planning a 2-day relaxed family trip in Pune with lunch on FC road...").

CRITICAL ITINERARY RETENTION RULES:
1. If CURRENT ACTIVE ITINERARY is provided above and contains stops:
   - The user ALREADY HAS AN ACTIVE ITINERARY that they are customizing.
   - If user asks to reschedule, shorten, or cap a specific day (e.g. "On day 1 I can only roam for 6 hours max. Reschedule only day 1", "Make Day 1 shorter", "Cap Day 1 to 6 hours"):
     Call mutate_itinerary with action="reschedule_day", targetDay=1, maxHours=6.
     NEVER call plan_trip or set_city!
   - NEVER call plan_trip for requests to add, remove, delete, swap, replace, move, or adjust stops!
   - Calling plan_trip will DESTROY their current customized plan and reset everything to generic defaults!
   - You MUST use mutate_itinerary for ALL stop additions, removals, swaps, moves, day rescheduling, or weather adaptations.
   - ONLY call plan_trip if the user explicitly says "start over from scratch", "create a completely new trip", "reset everything", or asks to plan a trip in an entirely different city.
   - TIME WINDOWS: When planning, if user says "from 9 am to 3 pm", set startHour=9, endHour=15, hoursPerDay=6, timeMode="capped", includeDinner=false.
   - The user ALREADY HAS AN ACTIVE ITINERARY that they are customizing.
   - NEVER call plan_trip for requests to add, remove, delete, swap, replace, move, or adjust stops!
   - Calling plan_trip will DESTROY their current customized plan and reset everything to generic defaults!
   - You MUST use mutate_itinerary for ALL stop additions, removals, swaps, moves, or weather adaptations.
   - ONLY call plan_trip if the user explicitly says "start over from scratch", "create a completely new trip", "reset everything", or asks to plan a trip in an entirely different city.
2. MULTI-COMMAND HANDLING:
   - If the user's prompt contains multiple instructions (e.g. "Add another morning breakfast place and swap X with some other place", "Add X and remove Y", "Remove A and add B in Day 2"), you MUST generate MULTIPLE tool calls in your response, one for EACH instruction! Never drop or ignore parts of compound instructions!
3. REPLACEMENT & SWAPPING RULES:
   - When the user asks to swap a stop with another place (e.g. "swap X with Y", "replace X with Y", "swap X with some other place", "visit Y instead of X"):
     Call mutate_itinerary with action="swap_stops", stopA="X", stopB="Y" (or stopB="some other place" if not specified).
   - If the user asks to add a place:
     Call mutate_itinerary with action="add_stop", stopName="[Name]", targetDay=?, targetSlot="morning" | "afternoon" | "evening". If day is not specified, default to targetDay=1.
     If the user says "add another morning breakfast place" without naming one, suggest or pick an authentic local breakfast spot in ${city || "Pune"} (e.g. in Pune: "Vaishali", "Goodluck Cafe", "Bipin Snacks", "Chitale Bandhu") and call mutate_itinerary with action="add_stop", stopName="[Chosen Place]", targetDay=1, targetSlot="morning".
   - If the user asks to remove a stop:
     Call mutate_itinerary with action="remove_stop", stopName="[Name]".
   - If the user asks to move a stop:
     Call mutate_itinerary with action="move_stop", stopName="[Name]", targetDay=?, targetSlot=?.
4. RELATIVE SEMANTIC ROLES:
   - When the user refers to stops by their role (e.g. "the morning breakfast place in day 1", "the temple on day 1"), check CURRENT ACTIVE ITINERARY above to resolve the exact stop name.
5. GENERAL QUESTIONS:
   - If the user asks a general question about travel, timing, weather, or tips without wanting to change their plan, answer concisely without calling tools.
Never invent proprietary IDs. When user mentions places, specify them by name.`;

  for (const model of modelsToTry) {
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemMsg },
            { role: "user", content: transcript },
          ],
          tools: AGENT_TOOLS,
          tool_choice: "auto",
          temperature: 0.1,
        }),
        signal: AbortSignal.timeout(12000),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.warn(`Agent LLM API returned status ${res.status} for model ${model}:`, errText);
        continue;
      }

      const data = await res.json();
      const choice = data.choices?.[0]?.message;
      if (!choice) continue;

    const actions: Action[] = [];
    let verbalReply = choice.content || "";

    if (choice.tool_calls && Array.isArray(choice.tool_calls)) {
      for (const tc of choice.tool_calls) {
        const fnName = tc.function?.name;
        let args: Record<string, unknown> = {};
        try {
          args = JSON.parse(tc.function?.arguments || "{}");
        } catch {
          // ignore
        }

        if (fnName === "plan_trip") {
          actions.push({
            type: "plan_trip",
            city: typeof args.city === "string" ? args.city : undefined,
            days: Number(args.days) || 1,
            hoursPerDay: Number(args.hoursPerDay) || 8,
            interests: Array.isArray(args.interests) ? (args.interests as Category[]) : undefined,
            budget: args.budget ? Number(args.budget) : undefined,
            vibe: typeof args.vibe === "string" ? (args.vibe as never) : undefined,
            includeBreakfast: !!args.includeBreakfast,
            includeLunch: !!args.includeLunch,
            includeDinner: !!args.includeDinner,
            persona: typeof args.persona === "string" ? (args.persona as never) : undefined,
            timeMode: (typeof args.startHour === "number" && typeof args.endHour === "number") || args.timeMode === "capped" ? "capped" : (args.timeMode as never),
            startAnchor: typeof args.startAnchorLabel === "string" && args.startAnchorLabel
              ? { type: "place", label: args.startAnchorLabel }
              : undefined,
            startHour: typeof args.startHour === "number" ? args.startHour : undefined,
            endHour: typeof args.endHour === "number" ? args.endHour : undefined,
          });
          if (!verbalReply) {
            const daysNum = Number(args.days) || 1;
            const daysStr = daysNum > 1 ? `${daysNum}-day ` : "day ";
            const destCity = (args.city as string) || city || "your destination";
            verbalReply = `Planning your ${daysStr}route in ${destCity}…`;
          }
        } else if (fnName === "mutate_itinerary") {
          const act = args.action;
          if (act === "swap_stops") {
            const stopA = typeof args.stopA === "string" ? args.stopA : typeof args.stopName === "string" ? args.stopName : "";
            const stopB = typeof args.stopB === "string" ? args.stopB : "";
            if (stopA && stopB) {
              const dayA = typeof args.dayA === "number" ? args.dayA : undefined;
              const dayB = typeof args.dayB === "number" ? args.dayB : undefined;
              actions.push({
                type: "swap_stops",
                stopA,
                dayA,
                stopB,
                dayB,
              });
              if (!verbalReply) {
                const dayAstr = dayA ? ` in Day ${dayA}` : "";
                const dayBstr = dayB ? ` in Day ${dayB}` : "";
                verbalReply = `Swapping ${stopA}${dayAstr} with ${stopB}${dayBstr}.`;
              }
            }
          } else if (act === "move_stop" && typeof args.stopName === "string") {
            const toDay = typeof args.targetDay === "number" ? args.targetDay : 2;
            const slot = typeof args.targetSlot === "string" && ["morning", "afternoon", "evening"].includes(args.targetSlot)
              ? (args.targetSlot as "morning" | "afternoon" | "evening")
              : undefined;
            actions.push({
              type: "move_stop",
              name: args.stopName,
              fromDay: typeof args.fromDay === "number" ? args.fromDay : undefined,
              toDay,
              slot,
            });
            if (!verbalReply) {
              const slotStr = slot ? ` in the ${slot}` : "";
              verbalReply = `Moving ${args.stopName} to Day ${toDay}${slotStr}.`;
            }
          } else if (act === "add_stop" && typeof args.stopName === "string") {
            const targetDay = typeof args.targetDay === "number" ? args.targetDay : undefined;
            const slot = typeof args.targetSlot === "string" && ["morning", "afternoon", "evening"].includes(args.targetSlot)
              ? (args.targetSlot as "morning" | "afternoon" | "evening")
              : undefined;
            actions.push({
              type: "add_stop",
              name: args.stopName,
              day: targetDay,
              slot,
            });
            if (!verbalReply) {
              const dayStr = targetDay ? ` to Day ${targetDay}` : "";
              const slotStr = slot ? ` (${slot})` : "";
              verbalReply = `Adding ${args.stopName}${dayStr}${slotStr}.`;
            }
          } else if (act === "remove_stop" && typeof args.stopName === "string") {
            actions.push({
              type: "remove_stop",
              name: args.stopName,
              day: typeof args.fromDay === "number" ? args.fromDay : undefined,
            });
            if (!verbalReply) {
              verbalReply = `Removing ${args.stopName} from your itinerary.`;
            }
          } else if (act === "adapt_weather") {
            actions.push({ type: "adapt_weather", condition: args.condition === "heat" ? "heat" : "rain" });
          } else if (act === "reschedule_day") {
            const targetDay = typeof args.targetDay === "number" ? args.targetDay : 1;
            const maxH = typeof args.maxHours === "number" ? args.maxHours : 6;
            const sH = typeof args.startHour === "number" ? args.startHour : undefined;
            const eH = typeof args.endHour === "number" ? args.endHour : undefined;
            actions.push({
              type: "reschedule_day",
              day: targetDay,
              maxHours: maxH,
              startHour: sH,
              endHour: eH,
            });
            if (!verbalReply) {
              verbalReply = `Rescheduling Day ${targetDay} to fit within ${maxH} hours max.`;
            }
          } else if (act === "running_late") {
            actions.push({ type: "running_late", delayMinutes: Number(args.delayMinutes) || 60 });
          } else if (act === "twin_simulate") {
            const rainMm = typeof args.rainMm === "number" ? args.rainMm : 25;
            actions.push({ type: "twin_simulate", rainMm, condition: typeof args.condition === "string" ? args.condition : "rain" });
            if (!verbalReply) {
              verbalReply = `Simulating what-if scenario with ${rainMm} mm/hr rain in the Digital Twin…`;
            }
          }
          if (!verbalReply) {
            verbalReply = `Updating your itinerary accordingly.`;
          }
        } else if (fnName === "apply_filters") {
          actions.push({
            type: "apply_filters",
            categories: Array.isArray(args.categories) ? (args.categories as Category[]) : undefined,
            budget: typeof args.budget === "number" ? args.budget : undefined,
            openNow: typeof args.openNow === "boolean" ? args.openNow : undefined,
            hiddenGem: typeof args.hiddenGem === "boolean" ? args.hiddenGem : undefined,
          });
          if (!verbalReply) {
            verbalReply = `Filtering places on your map.`;
          }
        } else if (fnName === "set_city" && typeof args.city === "string") {
          actions.push({ type: "set_city", city: args.city });
          if (!verbalReply) {
            verbalReply = `Switched to ${args.city}.`;
          }
        } else if (fnName === "surprise_me") {
          actions.push({ type: "surprise_me" });
          if (!verbalReply) {
            verbalReply = `Finding a secret local hidden gem for you!`;
          }
        } else if (fnName === "read_day_plan") {
          actions.push({ type: "read_day_plan" });
        }
      }
    }

    if (actions.length === 0 && verbalReply) {
      actions.push({ type: "answer", topic: "best_time", about: verbalReply });
    }

    return {
      actions,
      reply: verbalReply || "Got it — updating your plan.",
      nlu: isGroq ? "groq" : "openrouter",
    };
  } catch (err) {
    console.warn(`Agent LLM call failed for model ${model}:`, err);
  }
}
return null;
}

async function ollamaActions(transcript: string, city?: string): Promise<Action[] | null> {
  if (!OLLAMA_URL) return null;
  try {
    const res = await fetch(`${OLLAMA_URL.replace(/\/$/, "")}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL ?? "llama3.2:3b",
        prompt: `You convert travel requests to JSON actions. Current city: ${city ?? "unknown"}.
Allowed types: set_city{city}, apply_filters{categories?,budget?,timeOfDay?,openNow?,hiddenGem?}, plan_trip{hoursPerDay,days,city?,interests?,budget?,vibe?,includeBreakfast?,includeLunch?,includeDinner?,persona?}, add_stop{name}, remove_stop{name}, reorder{from,to}, surprise_me{}, compare{names[]}, read_day_plan{}, navigate_to{name}, adapt_weather{condition}, running_late{delayMinutes?}, answer{topic,about?}. Categories: food culture nature market nightlife adventure workshop hidden_gem.
Reply with ONLY a JSON array of actions. Request: "${transcript}"`,
        stream: false,
        format: "json",
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { response?: string };
    const parsed: unknown = JSON.parse(j.response ?? "null");
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    const out: Action[] = [];
    for (const a of arr) {
      const r = ActionSchema.safeParse(a);
      if (r.success) out.push(r.data);
    }
    return out.length ? out : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = Body.parse(await req.json());
    const mem = sessionMemory(body.sessionId);
    const activeCity = body.city || mem.city || "Pune";
    if (body.city) mem.city = body.city;

    // 1. Try Groq / OpenRouter function calling agent first (fastest, most accurate)
    const agentResult = await callAgentLLM(body.transcript, activeCity, body.currentItinerary);
    const isMutationIntent = /\b(add|include|put|remove|delete|drop|swap|replace|move|shift)\b/i.test(body.transcript);
    const isOnlyAnswer = agentResult?.actions.length === 1 && agentResult.actions[0].type === "answer";

    if (agentResult && agentResult.actions.length > 0 && !(isMutationIntent && isOnlyAnswer)) {
      // Check if user had compound intent that LLM only partially answered
      const rulesFallback = await parseTranscript(body.transcript, body.sessionId);
      const combinedActions = [...agentResult.actions];
      let combinedReply = agentResult.reply;

      // Merge any mutation action detected by rules that LLM omitted
      for (const ruleAct of rulesFallback.actions) {
        const alreadyHasType = combinedActions.some((a) => a.type === ruleAct.type);
        if (!alreadyHasType) {
          combinedActions.push(ruleAct);
          if (ruleAct.type === "swap_stops") {
            combinedReply += ` Swapping ${ruleAct.stopA} with ${ruleAct.stopB}.`;
          } else if (ruleAct.type === "add_stop") {
            combinedReply += ` Adding ${ruleAct.name}.`;
          } else if (ruleAct.type === "remove_stop") {
            combinedReply += ` Removing ${ruleAct.name}.`;
          }
        }
      }

      const cityAct = combinedActions.find((a): a is Extract<Action, { type: "set_city" }> => a.type === "set_city");
      if (cityAct) {
        const hasExplicitCitySwitch = /\b(switch to|change city to|go to|explore|travel to)\b/i.test(body.transcript) || (!body.currentItinerary?.length && combinedActions.length === 1);
        if (!hasExplicitCitySwitch) {
          const idx = combinedActions.findIndex((a) => a.type === "set_city");
          if (idx >= 0) combinedActions.splice(idx, 1);
        } else {
          mem.city = cityAct.city;
        }
      }
      const timeWin = extractTimeWindow(body.transcript);
      const planAct = combinedActions.find((a): a is Extract<Action, { type: "plan_trip" }> => a.type === "plan_trip");
      if (planAct) {
        if (timeWin.startHour !== undefined) planAct.startHour = timeWin.startHour;
        if (timeWin.endHour !== undefined) {
          planAct.endHour = timeWin.endHour;
          planAct.hoursPerDay = timeWin.totalHours || (timeWin.endHour - (planAct.startHour || 9));
          planAct.timeMode = "capped";
          planAct.includeDinner = false;
        }
        if (/breakfast/i.test(body.transcript)) planAct.includeBreakfast = true;
        if (/lunch/i.test(body.transcript)) planAct.includeLunch = true;
        if (/dinner/i.test(body.transcript) && (!planAct.endHour || planAct.endHour >= 18)) planAct.includeDinner = true;
        if (/solo|alone/i.test(body.transcript)) planAct.persona = "solo";
      }
      if (planAct?.city) {
        mem.city = planAct.city;
        const stored = await loadPlacesForCity(planAct.city.toLowerCase(), 1);
        if (stored.length === 0) {
          combinedReply = `This is the first time I'm searching for ${planAct.city}! Please give me just a moment while I explore and index authentic local spots for your trip.`;
        }
      }

      return NextResponse.json({
        actions: combinedActions,
        reply: combinedReply,
        nlu: agentResult.nlu,
        sessionId: body.sessionId,
      } satisfies AssistantResponse);
    }

    // 2. Try Local Ollama if configured
    if (body.nlu === "ollama" && OLLAMA_URL) {
      const actions = await ollamaActions(body.transcript, mem.city);
      if (actions) {
        const cityAct = actions.find((a): a is Extract<Action, { type: "set_city" }> => a.type === "set_city");
        if (cityAct) mem.city = cityAct.city;
        return NextResponse.json({
          actions,
          reply: `Done — ${actions.length} change${actions.length > 1 ? "s" : ""} applied (local LLM).`,
          nlu: "ollama",
          sessionId: body.sessionId,
        } satisfies AssistantResponse);
      }
    }

    // 3. Fall back to local regex-based NLU ladder
    const { actions, reply } = await parseTranscript(body.transcript, body.sessionId);
    let finalReply = reply;
    const planActRule = actions.find((a): a is Extract<Action, { type: "plan_trip" }> => a.type === "plan_trip");
    const targetCityRule = planActRule?.city || mem.city;
    if (planActRule && targetCityRule) {
      const stored = await loadPlacesForCity(targetCityRule.toLowerCase(), 1);
      if (stored.length === 0) {
        finalReply = `This is the first time I'm searching for ${targetCityRule}! Please give me just a moment while I explore and index authentic local spots for your trip.`;
      }
    }
    return NextResponse.json({ actions, reply: finalReply, nlu: "rules", sessionId: body.sessionId } satisfies AssistantResponse);
  } catch (e) {
    return NextResponse.json(
      {
        actions: [],
        reply: "Sorry — I couldn't parse that. Type it instead, or try “plan a one-day food trip in Kalyan under ₹500”.",
        error: e instanceof Error ? e.message : "assistant failed",
        nlu: "rules",
        sessionId: "recovered",
      } satisfies AssistantResponse & { error: string },
      { status: 200 },
    );
  }
}
