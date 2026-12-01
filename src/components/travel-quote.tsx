"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Copy, Check, Quote, RefreshCw, Sparkles } from "lucide-react";
import { useEffect, useState, useMemo } from "react";
import { toast } from "sonner";
import { cn, SPRING } from "./ui";

export interface TravelQuote {
  quote: string;
  author: string;
  context?: string;
  tag: "Heritage" | "Wanderlust" | "Local Lore" | "Slow Travel" | "Serendipity";
  origin?: string;
}

const QUOTES: TravelQuote[] = [
  {
    quote: "The real voyage of discovery consists not in seeking new landscapes, but in having new eyes.",
    author: "Marcel Proust",
    tag: "Slow Travel",
    context: "Notice the ancient stone steps, the scent of fresh cardamom chai, and the quiet alleys."
  },
  {
    quote: "सफ़र खूबसूरत है मंज़िल से भी। (The journey is more beautiful than the destination itself.)",
    author: "Classic Hindi Travel Lore",
    tag: "Wanderlust",
    context: "Take the unpaved detour; the most memorable conversations happen when you are not in a rush."
  },
  {
    quote: "Not all those who wander are lost — some are simply finding the stories carved into forgotten fortresses.",
    author: "J.R.R. Tolkien & Local Lore",
    tag: "Heritage",
    context: "Every ancient archway and bazaar has outlived empires. Walk gently."
  },
  {
    quote: "Travel isn't about checking boxes; it's about chai at a 50-year-old stall, quiet morning bells, and strangers who guide you with a smile.",
    author: "Roam Community Signal",
    tag: "Local Lore",
    context: "Hyperlocal open data captures what guidebooks miss."
  },
  {
    quote: "Live with no excuses and travel with no regrets. The world is a book, and those who do not travel read only one page.",
    author: "Saint Augustine",
    tag: "Wanderlust",
    context: "Step outside your usual routine and let curiosity lead."
  },
  {
    quote: "In the depth of ancient alleys and hilltop lookouts, silence speaks louder than the busiest highways.",
    author: "Indian Heritage Reflections",
    tag: "Serendipity",
    context: "Early mornings before 8 AM reveal the true pulse of any Indian town."
  },
  {
    quote: "To travel is to discover that everyone is wrong about other countries and cities — reality is infinitely richer.",
    author: "Aldous Huxley",
    tag: "Slow Travel",
    context: "Unfiltered community reviews always reveal authentic local magic."
  },
  {
    quote: "Look closely at the quiet ruins and old bazaars — they hold memories that modern towers can never build.",
    author: "Local Explorer Chronicles",
    tag: "Heritage",
    context: "Seek out the unticketed monuments and neighborhood craftsmen."
  }
];

export function TravelQuoteCard({
  cityName,
  className,
}: {
  cityName?: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [isAutoPlay, setIsAutoPlay] = useState(true);

  // Pick an initial quote based on date/city hash
  useEffect(() => {
    const hash = (cityName || "India")
      .split("")
      .reduce((acc, char) => acc + char.charCodeAt(0), new Date().getDate());
    setIndex(hash % QUOTES.length);
  }, [cityName]);

  // Auto-advance quotes every 14 seconds if not hovered/paused
  useEffect(() => {
    if (!isAutoPlay) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % QUOTES.length);
    }, 14000);
    return () => clearInterval(timer);
  }, [isAutoPlay]);

  const current = QUOTES[index];

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % QUOTES.length);
  };

  const handleCopy = () => {
    const text = `"${current.quote}" — ${current.author}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Quote copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const tagColors: Record<TravelQuote["tag"], string> = {
    Heritage: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25",
    Wanderlust: "bg-primary/15 text-primary border-primary/25",
    "Local Lore": "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
    "Slow Travel": "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/25",
    Serendipity: "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/25",
  };

  return (
    <div
      onMouseEnter={() => setIsAutoPlay(false)}
      onMouseLeave={() => setIsAutoPlay(true)}
      className={cn(
        "clay-raised relative overflow-hidden p-4 sm:p-5 transition-all duration-300 hover:shadow-lg",
        className
      )}
    >
      {/* Decorative ambient background accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-10 -bottom-10 h-36 w-36 rounded-full bg-primary/10 blur-2xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-10 -top-10 h-28 w-28 rounded-full bg-accent/10 blur-xl"
      />

      <div className="relative z-10 flex flex-col gap-3">
        {/* Header row with badge and actions */}
        <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Quote size={14} className="rotate-180" />
            </div>
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <span>Travel Philosophy</span>
              {cityName && (
                <>
                  <span className="opacity-40">•</span>
                  <span className="text-foreground font-semibold">
                    {cityName.split(",")[0]} Vibe
                  </span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold border",
                tagColors[current.tag]
              )}
            >
              {current.tag}
            </span>

            <button
              onClick={handleCopy}
              title="Copy quote"
              aria-label="Copy quote"
              className="clay-raised-sm flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:text-foreground transition-all"
            >
              {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
            </button>

            <button
              onClick={handleNext}
              title="Shuffle next quote"
              aria-label="Next quote"
              className="clay-raised-sm flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:text-primary transition-all active:rotate-180 duration-300"
            >
              <RefreshCw size={12} />
            </button>
          </div>
        </div>

        {/* Animated quote text */}
        <AnimatePresence mode="wait">
          <motion.div
            key={index}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col gap-1.5"
          >
            <p className="text-sm sm:text-base font-medium italic leading-relaxed text-foreground/95">
              “{current.quote}”
            </p>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs font-bold text-primary">
                — {current.author}
              </span>
              {current.context && (
                <span className="text-[11px] text-muted-foreground font-normal italic">
                  💡 {current.context}
                </span>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
