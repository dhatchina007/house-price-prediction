import axios from "axios";

type FrankfurterResponse = {
  base: string;
  date: string;
  rates: Record<string, number>;
};

const DEFAULT_USD_INR = 83.15;

let cachedRate: { rate: number; date: string; fetchedAt: number } | null = null;

export const getUsdToInrRate = async () => {
  const now = Date.now();
  if (cachedRate && now - cachedRate.fetchedAt < 1000 * 60 * 60) {
    return cachedRate;
  }

  try {
    const response = await axios.get<FrankfurterResponse>(
      "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR",
      { timeout: 8000 }
    );

    const rate = response.data.rates.INR;
    if (!rate) {
      throw new Error("INR rate not available");
    }

    cachedRate = {
      rate,
      date: response.data.date,
      fetchedAt: now,
    };

    return cachedRate;
  } catch {
    return {
      rate: DEFAULT_USD_INR,
      date: "fallback",
      fetchedAt: now,
    };
  }
};
