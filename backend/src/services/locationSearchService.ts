import axios from "axios";
import { env } from "../config/env";

export type LocationSuggestion = {
  displayName: string;
  latitude: number;
  longitude: number;
};

type NominatimSuggestion = {
  display_name: string;
  lat: string;
  lon: string;
};

export const searchLocations = async (
  query: string
): Promise<LocationSuggestion[]> => {
  if (!query.trim()) {
    return [];
  }

  const response = await axios.get<NominatimSuggestion[]>(env.GEOCODING_ENDPOINT, {
    headers: {
      "User-Agent": env.GEOCODING_USER_AGENT,
    },
    params: {
      q: query,
      format: "jsonv2",
      limit: 5,
    },
    timeout: 8000,
  });

  return response.data.map((item) => ({
    displayName: item.display_name,
    latitude: Number(item.lat),
    longitude: Number(item.lon),
  }));
};
