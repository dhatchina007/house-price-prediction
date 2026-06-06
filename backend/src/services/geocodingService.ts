import axios from "axios";
import { env } from "../config/env";

export type GeocodedLocation = {
  displayName: string;
  latitude: number;
  longitude: number;
  city?: string;
  region?: string;
  country?: string;
};

type NominatimRecord = {
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    county?: string;
    country?: string;
  };
};

export const geocodeLocation = async (
  location: string
): Promise<GeocodedLocation | null> => {
  if (!location.trim()) {
    return null;
  }

  try {
    const response = await axios.get<NominatimRecord[]>(env.GEOCODING_ENDPOINT, {
      headers: {
        "User-Agent": env.GEOCODING_USER_AGENT,
      },
      params: {
        q: location,
        format: "jsonv2",
        limit: 1,
        addressdetails: 1,
      },
      timeout: 8000,
    });

    const match = response.data[0];
    if (!match) {
      return null;
    }

    return {
      displayName: match.display_name,
      latitude: Number(match.lat),
      longitude: Number(match.lon),
      city:
        match.address?.city ||
        match.address?.town ||
        match.address?.village,
      region: match.address?.state || match.address?.county,
      country: match.address?.country,
    };
  } catch {
    return null;
  }
};
