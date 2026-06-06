import axios from "axios";
import { env } from "../config/env";

export const searchLocationInsights = async (location: string) => {
  if (!env.BING_API_KEY) return [];

  const response = await axios.get(env.BING_ENDPOINT, {
    headers: {
      "Ocp-Apim-Subscription-Key": env.BING_API_KEY,
    },
    params: {
      q: `${location} real estate trends`,
      count: 5,
    },
  });

  return response.data.webPages?.value || [];
};