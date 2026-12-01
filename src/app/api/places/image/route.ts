import { NextRequest, NextResponse } from "next/server";
import { getJson, tokenSim } from "@/lib/net";
import { extractCanonicalLandmark } from "@/lib/intelligence";
import { getVerifiedRealLandmarkPhoto } from "@/lib/place-images";

interface WikiSearchResponse {
  query?: {
    pages?: {
      title: string;
      pageid: number;
      thumbnail?: { source: string };
      imageinfo?: { thumburl?: string; url?: string }[];
    }[];
  };
}

// In-memory cache for fast lookups
const imageCache = new Map<string, string | null>();

const JUNK_MEDIA_RE =
  /\b(microform|signatuur|shelf|document|manuscript|score|sheet_music|libretto|signature|patent|stamp|seal|coin|banknote|chart|diagram|newspaper|gazette|archive|page_\d+|vol_\d+|scan|scanned|text|txt|pdf|djvu|svg|tif|tiff|amadeo|opera|manuscript|ledger|receipt|deed)\b/i;

const GENERIC_COMMERCIAL_RE =
  /\b(bar|restaurant|family restaurant|dhaba|eatery|canteen|bistro|pub|lounge|cafe|tea stall|bakery|mithai|shop|store|mart)\b/i;

function isValidPhotoUrl(url: string | undefined, title: string): boolean {
  if (!url) return false;
  if (JUNK_MEDIA_RE.test(title) || JUNK_MEDIA_RE.test(url)) return false;
  if (!/\.(jpe?g|png|webp)(\?|$)/i.test(url)) return false;
  return true;
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const name = searchParams.get("name")?.trim();
  const city = searchParams.get("city")?.trim() || "";

  if (!name || name.length < 3) {
    return NextResponse.json({ url: null });
  }

  const cacheKey = `${name.toLowerCase()}:${city.toLowerCase()}`;
  if (imageCache.has(cacheKey)) {
    return NextResponse.json({ url: imageCache.get(cacheKey) });
  }

  // 1. Check verified real landmark registry first (0ms instant lookup)
  const verified = getVerifiedRealLandmarkPhoto(name);
  if (verified) {
    imageCache.set(cacheKey, verified);
    return NextResponse.json({ url: verified, source: "Verified Landmark Registry" });
  }

  // If this is a generic local restaurant/bar (e.g. "Kaban Bar and Restaurant", "Janata Bar"),
  // avoid loose keyword searches on Commons that return scanned book pages/microfilms.
  const isGenericCommercial = GENERIC_COMMERCIAL_RE.test(name);
  const cleanName = extractCanonicalLandmark(name);

  // 2. Try Wikipedia PageImage search by landmark + city
  try {
    const query = city ? `${cleanName} ${city.split(",")[0]}` : cleanName;
    const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=3&prop=pageimages&pithumbsize=800&format=json&formatversion=2`;
    const wikiRes = await getJson<WikiSearchResponse>(wikiUrl, { timeoutMs: 4000, retries: 0 });
    const pages = wikiRes.query?.pages ?? [];
    for (const p of pages) {
      const url = p.thumbnail?.source;
      const title = p.title || "";
      // Require strong title similarity
      const sim = tokenSim(cleanName, title);
      if (url && isValidPhotoUrl(url, title) && (sim >= 70 || title.toLowerCase().includes(cleanName.toLowerCase()))) {
        imageCache.set(cacheKey, url);
        return NextResponse.json({ url, source: "Wikipedia" });
      }
    }
  } catch {
    /* continue */
  }

  // 3. For genuine landmarks / nature / heritage spots (NOT generic local bars/eateries), try Commons search
  if (!isGenericCommercial && cleanName.length >= 5) {
    try {
      const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanName)}&gsrnamespace=6&gsrlimit=3&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&formatversion=2`;
      const commonsRes = await getJson<WikiSearchResponse>(commonsUrl, { timeoutMs: 4000, retries: 0 });
      const pages = commonsRes.query?.pages ?? [];
      for (const p of pages) {
        const url = p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url;
        const title = p.title || "";
        const sim = tokenSim(cleanName, title.replace(/^File:/i, ""));
        if (url && isValidPhotoUrl(url, title) && sim >= 60) {
          imageCache.set(cacheKey, url);
          return NextResponse.json({ url, source: "Wikimedia Commons" });
        }
      }
    } catch {
      /* continue */
    }
  }

  // Cache negative result so we don't spam external APIs for missing places
  imageCache.set(cacheKey, null);
  return NextResponse.json({ url: null });
}
