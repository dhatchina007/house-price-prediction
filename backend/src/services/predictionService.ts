import { resolveMarketCalibration } from "./marketCalibrationService";
import { getMarketSummaryMatch, predictWithMlModel } from "./mlPredictionService";

type ZoningType =
  | "residential"
  | "commercial"
  | "industrial"
  | "mixed_use"
  | "agricultural"
  | "hospitality";

type RoadAccessType = "limited" | "local" | "arterial" | "highway";
type UtilityLevel = "basic" | "partial" | "full";
type RiskLevel = "low" | "medium" | "high";

export interface LandPredictionInput {
  location: string;
  country?: string;
  city?: string;
  region?: string;
  latitude?: number;
  longitude?: number;
  landAreaSqft: number;
  frontageFt: number;
  depthFt: number;
  zoning: ZoningType;
  roadAccess: RoadAccessType;
  utilityLevel: UtilityLevel;
  terrainGrade: number;
  floodRisk: RiskLevel;
  crimeIndex: number;
  schoolScore: number;
  transitScore: number;
  demandIndex: number;
  populationGrowthPct: number;
  distanceToCityCenterKm: number;
  nearbyProjectsScore: number;
}

const zoningMultiplier: Record<ZoningType, number> = {
  residential: 1,
  commercial: 1.34,
  industrial: 0.92,
  mixed_use: 1.22,
  agricultural: 0.58,
  hospitality: 1.15,
};

const roadAccessMultiplier: Record<RoadAccessType, number> = {
  limited: 0.84,
  local: 0.96,
  arterial: 1.08,
  highway: 1.16,
};

const utilityMultiplier: Record<UtilityLevel, number> = {
  basic: 0.88,
  partial: 0.97,
  full: 1.08,
};

const floodRiskMultiplier: Record<RiskLevel, number> = {
  low: 1.04,
  medium: 0.94,
  high: 0.78,
};

const urbanityPremium = {
  global_hub: 1.14,
  major_metro: 1.06,
  growing_metro: 1.03,
  regional: 0.94,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const round = (value: number) => Math.round(value);

export const predictLandValue = async (input: LandPredictionInput) => {
  const locationLabel = [input.city, input.region, input.country, input.location]
    .filter(Boolean)
    .join(", ");

  const calibration = resolveMarketCalibration(
    input.latitude,
    input.longitude,
    locationLabel || input.location
  );

  const lotShapeRatio =
    Math.min(input.frontageFt, input.depthFt) /
    Math.max(input.frontageFt, input.depthFt);

  const lotShapeMultiplier = clamp(0.82 + lotShapeRatio * 0.32, 0.82, 1.1);
  const terrainMultiplier = clamp(1.08 - input.terrainGrade * 0.025, 0.74, 1.08);
  const distanceMultiplier = clamp(
    1.22 - input.distanceToCityCenterKm * 0.018,
    0.7,
    1.22
  );
  const demandMultiplier = clamp(
    0.78 + input.demandIndex * 0.055,
    0.78,
    1.28
  );
  const schoolMultiplier = clamp(0.9 + input.schoolScore * 0.025, 0.9, 1.12);
  const transitMultiplier = clamp(0.9 + input.transitScore * 0.022, 0.88, 1.1);
  const crimeMultiplier = clamp(1.08 - input.crimeIndex * 0.02, 0.78, 1.08);
  const growthMultiplier = clamp(
    calibration.anchor.growthMultiplier + input.populationGrowthPct * 0.018,
    0.88,
    1.18
  );
  const projectMultiplier = clamp(
    0.95 + input.nearbyProjectsScore * 0.03,
    0.95,
    1.16
  );
  const scaleMultiplier = clamp(
    1.18 - Math.log10(Math.max(input.landAreaSqft, 1000)) * 0.08,
    0.82,
    1.08
  );

  const distanceCalibrationMultiplier =
    calibration.distanceKm === null
      ? 1
      : clamp(1.12 - calibration.distanceKm / 4000, 0.76, 1.12);

  let predictedPricePerSqft =
    calibration.anchor.basePricePerSqftUsd *
    calibration.anchor.demandMultiplier *
    urbanityPremium[calibration.anchor.urbanity] *
    distanceCalibrationMultiplier *
    zoningMultiplier[input.zoning] *
    roadAccessMultiplier[input.roadAccess] *
    utilityMultiplier[input.utilityLevel] *
    floodRiskMultiplier[input.floodRisk] *
    lotShapeMultiplier *
    terrainMultiplier *
    distanceMultiplier *
    demandMultiplier *
    schoolMultiplier *
    transitMultiplier *
    crimeMultiplier *
    growthMultiplier *
    projectMultiplier *
    scaleMultiplier;

  const mlPrediction =
    input.latitude !== undefined && input.longitude !== undefined
      ? await predictWithMlModel({
          landAreaSqft: input.landAreaSqft,
          latitude: input.latitude,
          longitude: input.longitude,
          country: input.country,
          zoning: input.zoning,
          borough:
            input.region && ["Manhattan", "Bronx", "Brooklyn", "Queens", "Staten Island"].includes(input.region)
              ? input.region
              : undefined,
        })
      : null;

  const realMarketMatch = getMarketSummaryMatch(locationLabel || input.location);
  if (realMarketMatch?.medianSalePrice) {
    const marketAdjustment = clamp(
      realMarketMatch.medianSalePrice / 600000,
      0.8,
      1.35
    );
    predictedPricePerSqft *= marketAdjustment;
  }

  const heuristicLandValue = predictedPricePerSqft * input.landAreaSqft;
  const predictedLandValue = mlPrediction
    ? round(heuristicLandValue * 0.55 + mlPrediction * 0.45)
    : round(heuristicLandValue);
  predictedPricePerSqft = predictedLandValue / input.landAreaSqft;

  const dataCoverageSignals = [
    input.country ? 1 : 0,
    input.city ? 1 : 0,
    input.latitude !== undefined ? 1 : 0,
    input.longitude !== undefined ? 1 : 0,
    calibration.distanceKm !== null ? 1 : 0,
  ].reduce((sum, item) => sum + item, 0);

  const confidenceScore = clamp(
    50 +
      dataCoverageSignals * 6 +
      input.demandIndex * 1.6 +
      input.schoolScore +
      input.transitScore -
      input.crimeIndex * 1.4 -
      (input.floodRisk === "high" ? 10 : input.floodRisk === "medium" ? 4 : 0),
    45,
    92
  );

  const volatility =
    0.09 +
    (calibration.distanceKm !== null ? Math.min(calibration.distanceKm / 15000, 0.08) : 0.05) +
    (input.floodRisk === "high" ? 0.06 : input.floodRisk === "medium" ? 0.03 : 0);

  const valuationBand = {
    low: round(predictedLandValue * (1 - volatility)),
    mid: round(predictedLandValue),
    high: round(predictedLandValue * (1 + volatility)),
  };

  const summary =
    "Estimated from a calibrated market anchor, geocoded location context, and parcel-level drivers such as zoning, access, utilities, terrain, demand, and risk.";

  return {
    locationLabel: locationLabel || input.location,
    currency: "USD",
    predictedPricePerSqft: round(predictedPricePerSqft),
    predictedLandValue: round(predictedLandValue),
    confidenceScore: round(confidenceScore),
    valuationBand,
    summary,
    calibration: {
      anchorMarket: `${calibration.anchor.city}, ${calibration.anchor.country}`,
      anchorUrbanity: calibration.anchor.urbanity,
      calibrationMode: calibration.calibrationMode,
      distanceToAnchorKm: calibration.distanceKm,
    },
    modelSignals: {
      usedMlModel: Boolean(mlPrediction),
      mlEstimatedValue: mlPrediction,
      realMarketMatch,
    },
    factorBreakdown: [
      { label: "Anchor baseline", impact: calibration.anchor.basePricePerSqftUsd },
      { label: "Anchor demand", impact: calibration.anchor.demandMultiplier },
      { label: "Calibration distance", impact: round(distanceCalibrationMultiplier * 100) / 100 },
      { label: "Zoning value", impact: zoningMultiplier[input.zoning] },
      { label: "Road access", impact: roadAccessMultiplier[input.roadAccess] },
      { label: "Utilities", impact: utilityMultiplier[input.utilityLevel] },
      { label: "Flood risk", impact: floodRiskMultiplier[input.floodRisk] },
      { label: "City-center distance", impact: round(distanceMultiplier * 100) / 100 },
    ],
    assumptions: [
      "Values are normalized into USD for cross-market comparison.",
      "Geocoding, real-data market summaries, and the optional ONNX model improve location awareness but do not replace parcel-level comparable sales.",
      "For appraisal-grade accuracy, connect this workflow to real sales comps, zoning datasets, GIS layers, and market-specific retraining.",
    ],
  };
};
