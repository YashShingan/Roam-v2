"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  Music,
  Pause,
  Play,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn, SPRING } from "./ui";

export interface RadioStation {
  id: string;
  name: string;
  genre: string;
  streamUrl: string;
  bitrate?: number;
}

// Curated 100% free, reliable Indian radio streams (keyless / open-access)
const CURATED_STATIONS: RadioStation[] = [
  {
    id: "mirchi-top",
    name: "Bollywood Hits & Pop",
    genre: "Bollywood / Hindi",
    streamUrl: "https://stream.zeno.fm/f3wvbbqmdg8uv",
  },
  {
    id: "indie-chai",
    name: "Chai & Acoustic Indie",
    genre: "Chill / Indie / Folk",
    streamUrl: "https://stream.zeno.fm/78wqv9u9r7zuv",
  },
  {
    id: "retro-classics",
    name: "Vividh Retro Classics",
    genre: "Golden Era / 70s-90s",
    streamUrl: "https://stream.zeno.fm/0r0xa792kwzuv",
  },
  {
    id: "classical-ragas",
    name: "Sitar & Classical Ragas",
    genre: "Indian Classical",
    streamUrl: "https://stream.zeno.fm/5wqvv9u9r7zuv",
  },
  {
    id: "punjabi-beats",
    name: "Punjabi & Folk Beats",
    genre: "Bhangra / Folk",
    streamUrl: "https://stream.zeno.fm/yr68c792kwzuv",
  },
];

export function RadioPlayer({
  cityName,
  className,
}: {
  cityName?: string;
  className?: string;
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedStation, setSelectedStation] = useState<RadioStation>(CURATED_STATIONS[0]);
  const [stations, setStations] = useState<RadioStation[]>(CURATED_STATIONS);
  const [isLoading, setIsLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Fetch live stations from open Radio Browser API with graceful fallback
  useEffect(() => {
    let cancelled = false;
    async function fetchOpenRadio() {
      try {
        const res = await fetch(
          "https://de1.api.radio-browser.info/json/stations/bycountry/India?limit=15&order=votes&reverse=true",
          { headers: { "User-Agent": "RoamTravelApp/1.0" } }
        );
        if (res.ok) {
          const data = (await res.json()) as Array<{
            stationuuid: string;
            name: string;
            tags: string;
            url_resolved: string;
            bitrate: number;
          }>;
          if (!cancelled && Array.isArray(data) && data.length > 0) {
            const parsed: RadioStation[] = data
              .filter((s) => s.url_resolved && s.name)
              .slice(0, 10)
              .map((s) => ({
                id: s.stationuuid,
                name: s.name.length > 24 ? `${s.name.slice(0, 23)}…` : s.name,
                genre: s.tags?.split(",")[0]?.trim() || "Local Radio",
                streamUrl: s.url_resolved,
                bitrate: s.bitrate,
              }));
            if (parsed.length > 0) {
              setStations([...CURATED_STATIONS, ...parsed]);
            }
          }
        }
      } catch {
        // Keep curated fallback stations on network error
      }
    }
    void fetchOpenRadio();
    return () => {
      cancelled = true;
    };
  }, []);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setIsLoading(true);
      audioRef.current
        .play()
        .then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setIsLoading(false);
        });
    }
  };

  const handleStationChange = (station: RadioStation) => {
    setSelectedStation(station);
    setIsLoading(true);
    if (audioRef.current) {
      audioRef.current.src = station.streamUrl;
      if (isPlaying) {
        audioRef.current
          .play()
          .then(() => setIsLoading(false))
          .catch(() => {
            setIsPlaying(false);
            setIsLoading(false);
          });
      } else {
        setIsLoading(false);
      }
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const cityNameOnly = cityName?.split(",")[0] || "City";

  return (
    <div
      className={cn(
        "fixed bottom-5 right-5 z-40 no-print select-none",
        className
      )}
      role="region"
      aria-label="Local Explorer Radio"
    >
      <audio
        ref={audioRef}
        src={selectedStation.streamUrl}
        preload="none"
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => {
          setIsLoading(false);
          setIsPlaying(true);
        }}
        onError={() => {
          setIsLoading(false);
          setIsPlaying(false);
        }}
      />

      <AnimatePresence mode="wait">
        {isExpanded ? (
          /* Expanded Floating Radio Card */
          <motion.div
            key="expanded-radio"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={SPRING}
            className="clay-raised w-80 sm:w-84 rounded-[26px] p-4 shadow-2xl border border-border/40 bg-card/95 backdrop-blur-md space-y-3.5"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/40 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl clay-primary text-white shadow-sm">
                  <Radio size={16} />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Ambient Radio
                  </h3>
                  <p className="text-sm font-extrabold text-foreground truncate max-w-[170px]">
                    {cityNameOnly} Soundscape
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsExpanded(false)}
                className="clay-raised-sm p-1.5 rounded-xl hover:text-primary transition-colors text-muted-foreground"
                title="Minimize player"
                aria-label="Minimize player"
              >
                <ChevronDown size={16} />
              </button>
            </div>

            {/* Now Playing Banner & Play Controls */}
            <div className="clay-raised-sm rounded-2xl p-3 bg-surface/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1 pr-2">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-primary truncate">
                    {selectedStation.genre}
                  </span>
                  <p className="text-sm font-extrabold text-foreground truncate">
                    {selectedStation.name}
                  </p>
                </div>

                {/* Animated Equalizer Waves */}
                {isPlaying && (
                  <div className="flex items-end gap-[3px] h-4 px-1 shrink-0" aria-hidden>
                    <span className="w-1 bg-primary rounded-full animate-[bounce_0.8s_ease-in-out_infinite]" style={{ height: "100%" }} />
                    <span className="w-1 bg-primary rounded-full animate-[bounce_1.1s_ease-in-out_infinite_0.2s]" style={{ height: "65%" }} />
                    <span className="w-1 bg-primary rounded-full animate-[bounce_0.7s_ease-in-out_infinite_0.4s]" style={{ height: "85%" }} />
                    <span className="w-1 bg-primary rounded-full animate-[bounce_0.9s_ease-in-out_infinite_0.1s]" style={{ height: "50%" }} />
                  </div>
                )}
              </div>

              {/* Action Buttons Row */}
              <div className="flex items-center justify-between pt-1 border-t border-border/30">
                <button
                  onClick={togglePlay}
                  disabled={isLoading}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white transition-transform active:scale-95 shadow-md",
                    isPlaying ? "clay-primary" : "bg-primary hover:bg-primary/90"
                  )}
                >
                  {isLoading ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : isPlaying ? (
                    <>
                      <Pause size={14} className="fill-current" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play size={14} className="fill-current ml-0.5" />
                      <span>Tune In Live</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleMute}
                    aria-label={isMuted ? "Unmute radio" : "Mute radio"}
                    className="clay-raised-sm p-2 rounded-xl text-muted-foreground hover:text-foreground transition-all"
                  >
                    {isMuted ? <VolumeX size={14} className="text-red-400" /> : <Volume2 size={14} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Stations List */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Channels & Vibes
              </span>
              <div className="max-h-40 overflow-y-auto space-y-1 pr-1 -mr-1">
                {stations.map((s) => {
                  const isCur = selectedStation.id === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => handleStationChange(s)}
                      className={cn(
                        "w-full flex items-center justify-between p-2 rounded-xl text-left text-xs transition-all",
                        isCur
                          ? "clay-primary text-white font-bold shadow-sm"
                          : "clay-raised-sm text-foreground hover:clay-lift"
                      )}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate">{s.name}</p>
                        <p className={cn("text-[10px] truncate", isCur ? "text-white/80" : "text-muted-foreground")}>
                          {s.genre}
                        </p>
                      </div>
                      {isCur && isPlaying && (
                        <span className="h-2 w-2 rounded-full bg-white animate-ping shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ) : (
          /* Collapsed Sleek Floating Pill at Bottom-Right */
          <motion.div
            key="collapsed-radio"
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={SPRING}
            className={cn(
              "clay-raised flex items-center gap-2 p-1.5 sm:p-2 rounded-full shadow-xl border border-border/40 bg-card/90 backdrop-blur-md transition-all hover:clay-lift cursor-pointer",
              isPlaying && "ring-2 ring-primary/40 shadow-primary/20"
            )}
            onClick={() => setIsExpanded(true)}
            title="Open Local Explorer Radio"
          >
            {/* Direct Play/Pause Button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              disabled={isLoading}
              aria-label={isPlaying ? "Pause radio" : "Play radio"}
              className={cn(
                "flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-transform active:scale-95 shrink-0 shadow-md",
                isPlaying
                  ? "clay-primary text-white"
                  : "bg-surface hover:bg-card text-foreground hover:text-primary"
              )}
            >
              {isLoading ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : isPlaying ? (
                <Pause size={14} className="fill-current" />
              ) : (
                <Play size={14} className="fill-current ml-0.5" />
              )}
            </button>

            {/* Label & Equalizer Display */}
            <div className="flex items-center gap-2 pr-2 min-w-0">
              <div className="flex flex-col min-w-0 max-w-[130px] sm:max-w-[170px]">
                <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                  <Radio size={10} className={isPlaying ? "text-primary animate-pulse" : ""} />
                  {isPlaying ? "Now Playing" : "Local Radio"}
                </span>
                <span className="text-xs font-bold text-foreground truncate">
                  {isPlaying ? selectedStation.name : `${cityNameOnly} Beats`}
                </span>
              </div>

              {isPlaying && (
                <div className="flex items-end gap-[2px] h-3.5 px-0.5 shrink-0" aria-hidden>
                  <span className="w-1 bg-primary rounded-full animate-[bounce_0.8s_ease-in-out_infinite]" style={{ height: "100%" }} />
                  <span className="w-1 bg-primary rounded-full animate-[bounce_1.1s_ease-in-out_infinite_0.2s]" style={{ height: "65%" }} />
                  <span className="w-1 bg-primary rounded-full animate-[bounce_0.7s_ease-in-out_infinite_0.4s]" style={{ height: "85%" }} />
                </div>
              )}

              <div className="text-muted-foreground hover:text-foreground pl-1 shrink-0">
                <ChevronUp size={14} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
