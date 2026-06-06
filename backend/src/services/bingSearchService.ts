import axios from "axios";
import { env } from "../config/env";

export const searchLocationInsights = async (location: string) => {
  if (!env.BING_API_KEY || env.BING_API_KEY === "your_key_here") {
    return [
      {
        name: `No live market feed configured for ${location}`,
        url: "",
        snippet:
          "Add a Bing Search API key to fetch live articles and local market commentary.",
      },
    ];
  }

  try {
    const response = await axios.get(env.BING_ENDPOINT, {
      headers: {
        "Ocp-Apim-Subscription-Key": env.BING_API_KEY,
      },
      params: {
        q: `${location} land value trends real estate infrastructure growth`,
        count: 5,
      },
    });

    return response.data.webPages?.value || [];
  } catch {
    return [
      {
        name: `Market feed unavailable for ${location}`,
        url: "",
        snippet:
          "The valuation still completed, but live web insights could not be fetched right now.",
      },
    ];
  }
};
