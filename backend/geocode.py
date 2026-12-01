# ─── Geocode helpers: Nominatim + Photon + Open-Meteo (resilient fallback) ───
from __future__ import annotations

import urllib.parse
from typing import Optional
from net import fetch_json, cached

# Built-in coordinate fallback for popular Indian hubs so external geocoder blocks never break discovery.
KNOWN_CITIES: dict[str, tuple[str, float, float]] = {
    "pune": ("Pune, Maharashtra, India", 18.5204, 73.8567),
    "mumbai": ("Mumbai, Maharashtra, India", 19.0760, 72.8777),
    "kalyan": ("Kalyan, Maharashtra, India", 19.2403, 73.1305),
    "thane": ("Thane, Maharashtra, India", 19.2183, 72.9781),
    "nashik": ("Nashik, Maharashtra, India", 19.9975, 73.7898),
    "jaipur": ("Jaipur, Rajasthan, India", 26.9124, 75.7873),
    "varanasi": ("Varanasi, Uttar Pradesh, India", 25.3176, 82.9739),
    "kochi": ("Kochi, Kerala, India", 9.9312, 76.2673),
    "cochin": ("Kochi, Kerala, India", 9.9312, 76.2673),
    "udaipur": ("Udaipur, Rajasthan, India", 24.5854, 73.7125),
    "delhi": ("Delhi, India", 28.6139, 77.2090),
    "new delhi": ("New Delhi, Delhi, India", 28.6139, 77.2090),
    "bengaluru": ("Bengaluru, Karnataka, India", 12.9716, 77.5946),
    "bangalore": ("Bengaluru, Karnataka, India", 12.9716, 77.5946),
    "hyderabad": ("Hyderabad, Telangana, India", 17.3850, 78.4867),
    "chennai": ("Chennai, Tamil Nadu, India", 13.0827, 80.2707),
    "kolkata": ("Kolkata, West Bengal, India", 22.5726, 88.3639),
    "ahmedabad": ("Ahmedabad, Gujarat, India", 23.0225, 72.5714),
    "goa": ("Goa, India", 15.2993, 74.1240),
    "panaji": ("Panaji, Goa, India", 15.4909, 73.8278),
    "hampi": ("Hampi, Karnataka, India", 15.3350, 76.4600),
    "shimla": ("Shimla, Himachal Pradesh, India", 31.1048, 77.1734),
    "manali": ("Manali, Himachal Pradesh, India", 32.2432, 77.1892),
    "rishikesh": ("Rishikesh, Uttarakhand, India", 30.0869, 78.2676),
    "ooty": ("Udhagamandalam, Tamil Nadu, India", 11.4102, 76.6950),
    "gokarna": ("Gokarna, Karnataka, India", 14.5479, 74.3188),
}


async def nominatim_geocode(query: str) -> Optional[dict]:
    """Geocode a city name → {lat, lon, display_name, bbox} with Photon + Open-Meteo fallbacks."""
    q_clean = query.strip()
    if not q_clean:
        return None

    async def _fetch():
        encoded = urllib.parse.quote(q_clean)

        # 1. Primary: Nominatim (note: cloud IPs occasionally receive HTTP 629/403/429)
        try:
            url = (
                f"https://nominatim.openstreetmap.org/search"
                f"?q={encoded}&format=jsonv2&limit=1&addressdetails=1&accept-language=en"
            )
            data = await fetch_json(url, timeout_ms=6000, retries=0, headers={"Accept-Language": "en"})
            if data:
                hit = data[0]
                return {
                    "lat": float(hit["lat"]),
                    "lon": float(hit["lon"]),
                    "display_name": hit.get("display_name", q_clean),
                    "bbox": hit.get("boundingbox"),
                }
        except Exception:
            pass

        # 2. Fallback A: Photon (Komoot OpenStreetMap index — keyless, cloud-friendly)
        try:
            ph_url = f"https://photon.komoot.io/api/?q={encoded}&limit=1&lang=en"
            ph = await fetch_json(ph_url, timeout_ms=7000, retries=1)
            features = ph.get("features") or []
            if features:
                feat = features[0]
                props = feat.get("properties") or {}
                coords = (feat.get("geometry") or {}).get("coordinates") or []
                if len(coords) >= 2:
                    label_parts = [
                        props.get("name") or props.get("city") or q_clean,
                        props.get("state"),
                        props.get("country"),
                    ]
                    label = ", ".join([p for p in label_parts if p])
                    return {
                        "lat": float(coords[1]),
                        "lon": float(coords[0]),
                        "display_name": label or q_clean,
                        "bbox": None,
                    }
        except Exception:
            pass

        # 3. Fallback B: Open-Meteo Geocoding API (keyless, fast, no rate-limit blocks)
        try:
            om_url = f"https://geocoding-api.open-meteo.com/v1/search?name={encoded}&count=1&language=en&format=json"
            om = await fetch_json(om_url, timeout_ms=7000, retries=1)
            results = om.get("results") or []
            if results:
                r = results[0]
                label = ", ".join([p for p in [r.get("name"), r.get("admin1"), r.get("country")] if p])
                return {
                    "lat": float(r["latitude"]),
                    "lon": float(r["longitude"]),
                    "display_name": label or q_clean,
                    "bbox": None,
                }
        except Exception:
            pass

        # 4. Fallback C: Built-in Indian hubs
        known = KNOWN_CITIES.get(q_clean.lower())
        if known:
            return {
                "lat": known[1],
                "lon": known[2],
                "display_name": known[0],
                "bbox": None,
            }

        return None

    return await cached(f"geo:{q_clean.lower()}", _fetch)


async def reverse_geocode_address(lat: float, lon: float) -> str:
    """Reverse geocode coords to a human-readable street address via Photon / Nominatim."""
    cache_key = f"rev_addr:{round(lat, 3)}:{round(lon, 3)}"

    async def _fetch() -> str:
        # 1. Try Photon reverse (instant, keyless)
        try:
            url = f"https://photon.komoot.io/reverse?lat={lat}&lon={lon}"
            data = await fetch_json(url, timeout_ms=4000, retries=0)
            if data and data.get("features"):
                p = data["features"][0].get("properties", {})
                parts = [
                    p.get("street") or (p.get("name") if p.get("name") != p.get("city") else None),
                    p.get("locality") or p.get("district"),
                    p.get("city"),
                ]
                clean = [x for x in parts if x and x.strip()]
                unique = list(dict.fromkeys(clean))
                if unique:
                    return ", ".join(unique)
        except Exception:
            pass

        # 2. Try Nominatim reverse
        try:
            url = f"https://nominatim.openstreetmap.org/reverse?lat={lat}&lon={lon}&format=jsonv2&zoom=18&addressdetails=1"
            data = await fetch_json(url, timeout_ms=5000, retries=0)
            if data:
                addr = data.get("address", {})
                road = addr.get("road") or addr.get("pedestrian") or addr.get("suburb") or addr.get("neighbourhood")
                city = addr.get("city") or addr.get("town") or addr.get("village")
                clean = [x for x in [road, city] if x]
                if clean:
                    return ", ".join(clean)
                disp = data.get("display_name", "")
                if disp:
                    return ", ".join(disp.split(",")[:3])
        except Exception:
            pass

        return ""

    return await cached(cache_key, _fetch)


async def nominatim_reverse(lat: float, lon: float) -> Optional[dict]:
    """Reverse geocode → {city, display_name} with Photon fallback."""
    try:
        url = (
            f"https://nominatim.openstreetmap.org/reverse"
            f"?lat={lat}&lon={lon}&format=jsonv2&zoom=10"
        )
        data = await fetch_json(url, timeout_ms=6000, retries=0)
        if data:
            addr = data.get("address", {})
            city = (
                addr.get("city")
                or addr.get("town")
                or addr.get("village")
                or addr.get("county")
                or data.get("display_name", "").split(",")[0]
            )
            return {"city": city, "display_name": data.get("display_name", "")}
    except Exception:
        pass

    try:
        ph = await fetch_json(f"https://photon.komoot.io/reverse?lat={lat}&lon={lon}", timeout_ms=5000, retries=0)
        features = ph.get("features") or []
        if features:
            p = features[0].get("properties") or {}
            city = p.get("city") or p.get("town") or p.get("name") or ""
            label = ", ".join([x for x in [city, p.get("state"), p.get("country")] if x])
            if city:
                return {"city": city, "display_name": label}
    except Exception:
        pass

    return None


async def photon_autocomplete(query: str, limit: int = 6) -> list[dict]:
    """Autocomplete city names via Photon (OSM index)."""
    if len(query.strip()) < 2:
        return []

    async def _fetch():
        encoded = urllib.parse.quote(query.strip())
        url = (
            f"https://photon.komoot.io/api/"
            f"?q={encoded}&limit={limit}&osm_tag=place"
        )
        data = await fetch_json(url, timeout_ms=5000)
        features = data.get("features", [])
        results = []
        for f in features:
            props = f.get("properties", {})
            coords = f.get("geometry", {}).get("coordinates", [0, 0])
            city = props.get("city") or props.get("name") or ""
            label_parts = [city]
            if props.get("state"):
                label_parts.append(props["state"])
            if props.get("country"):
                label_parts.append(props["country"])
            results.append({
                "city": city,
                "label": ", ".join([p for p in label_parts if p]),
                "lat": coords[1],
                "lon": coords[0],
            })
        return results

    return await cached(f"photon:{query.lower().strip()}", _fetch)


async def geocode_city(city: str) -> Optional[dict]:
    """Main geocoding entry point — resilient across Nominatim, Photon, and Open-Meteo."""
    result = await nominatim_geocode(city)
    if not result:
        return None
    label = result["display_name"]
    return {
        "city": city.strip(),
        "lat": result["lat"],
        "lon": result["lon"],
        "label": label,
        "bbox": result.get("bbox"),
    }
