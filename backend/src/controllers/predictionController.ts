import { Request, Response } from "express";
import { searchLocationInsights } from "../services/bingSearchService";
import { getUsdToInrRate } from "../services/currencyService";
import { geocodeLocation } from "../services/geocodingService";
import { predictLandValue } from "../services/predictionService";
import { predictionSchema } from "../validators/predictionValidator";

export const getPrediction = async (req: Request, res: Response) => {
  try {
    const validated = predictionSchema.parse(req.body);
    const geocoded =
      validated.latitude !== undefined && validated.longitude !== undefined
        ? null
        : await geocodeLocation(
            [validated.location, validated.city, validated.region, validated.country]
              .filter(Boolean)
              .join(", ")
          );

    const enrichedInput = {
      ...validated,
      latitude: validated.latitude ?? geocoded?.latitude,
      longitude: validated.longitude ?? geocoded?.longitude,
      city: validated.city ?? geocoded?.city,
      region: validated.region ?? geocoded?.region,
      country: validated.country ?? geocoded?.country,
    };

    const valuation = await predictLandValue(enrichedInput);
    const insights = await searchLocationInsights(geocoded?.displayName || valuation.locationLabel);
    const exchange = await getUsdToInrRate();
    const toInr = (value: number) => Math.round(value * exchange.rate);

    res.json({
      success: true,
      ...valuation,
      displayCurrency: "INR",
      currencyConversion: {
        baseCurrency: "USD",
        targetCurrency: "INR",
        rate: exchange.rate,
        date: exchange.date,
      },
      predictedLandValueInr: toInr(valuation.predictedLandValue),
      predictedPricePerSqftInr: toInr(valuation.predictedPricePerSqft),
      valuationBandInr: {
        low: toInr(valuation.valuationBand.low),
        mid: toInr(valuation.valuationBand.mid),
        high: toInr(valuation.valuationBand.high),
      },
      geocoding: geocoded
        ? {
            displayName: geocoded.displayName,
            latitude: geocoded.latitude,
            longitude: geocoded.longitude,
          }
        : null,
      marketInsights: insights,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Prediction request failed.";

    res.status(400).json({
      success: false,
      message,
    });
  }
};
