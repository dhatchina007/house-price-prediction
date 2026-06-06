import { marketAnchors } from "../data/marketAnchors";

const toRadians = (value: number) => (value * Math.PI) / 180;

const haversineKm = (
  latitudeA: number,
  longitudeA: number,
  latitudeB: number,
  longitudeB: number
) => {
  const earthRadiusKm = 6371;
  const dLat = toRadians(latitudeB - latitudeA);
  const dLon = toRadians(longitudeB - longitudeA);
  const lat1 = toRadians(latitudeA);
  const lat2 = toRadians(latitudeB);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
};

export const resolveMarketCalibration = (
  latitude?: number,
  longitude?: number,
  locationLabel?: string
) => {
  const normalized = (locationLabel || "").toLowerCase();

  const directMatch = marketAnchors.find((anchor) => {
    const haystack = `${anchor.city}, ${anchor.region}, ${anchor.country}`.toLowerCase();
    return normalized.includes(anchor.city.toLowerCase()) || normalized === haystack;
  });

  if (!latitude || !longitude) {
    return {
      anchor: directMatch || marketAnchors.find((item) => item.city === "Bengaluru")!,
      distanceKm: directMatch ? 0 : null,
      calibrationMode: directMatch ? "name_match" : "fallback_anchor",
    };
  }

  const ranked = marketAnchors
    .map((anchor) => ({
      anchor,
      distanceKm: haversineKm(
        latitude,
        longitude,
        anchor.latitude,
        anchor.longitude
      ),
    }))
    .sort((left, right) => left.distanceKm - right.distanceKm);

  const nearest = ranked[0];

  return {
    anchor: nearest.anchor,
    distanceKm: Math.round(nearest.distanceKm),
    calibrationMode: directMatch ? "name_and_distance" : "distance_match",
  };
};
