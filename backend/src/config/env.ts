import dotenv from "dotenv";

dotenv.config();

export const env = {
  PORT: process.env.PORT || 5000,
  BING_API_KEY: process.env.BING_API_KEY || "",
  BING_ENDPOINT: process.env.BING_ENDPOINT || "",
  GEOCODING_ENDPOINT:
    process.env.GEOCODING_ENDPOINT || "https://nominatim.openstreetmap.org/search",
  GEOCODING_USER_AGENT:
    process.env.GEOCODING_USER_AGENT || "global-land-valuation-app/2.0",
};
