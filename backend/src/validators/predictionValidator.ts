import { z } from "zod";

export const predictionSchema = z
  .object({
    location: z.string().min(2),
    country: z.string().optional(),
    city: z.string().optional(),
    region: z.string().optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    landAreaSqft: z.number().min(200).optional(),
    frontageFt: z.number().min(10).optional(),
    depthFt: z.number().min(10).optional(),
    zoning: z
      .enum([
        "residential",
        "commercial",
        "industrial",
        "mixed_use",
        "agricultural",
        "hospitality",
      ])
      .default("residential"),
    roadAccess: z
      .enum(["limited", "local", "arterial", "highway"])
      .default("local"),
    utilityLevel: z.enum(["basic", "partial", "full"]).default("partial"),
    terrainGrade: z.number().min(0).max(10).default(3),
    floodRisk: z.enum(["low", "medium", "high"]).default("low"),
    crimeIndex: z.number().min(0).max(10).default(4),
    schoolScore: z.number().min(0).max(10).default(5),
    transitScore: z.number().min(0).max(10).default(5),
    demandIndex: z.number().min(0).max(10).default(6),
    populationGrowthPct: z.number().min(-5).max(15).default(2.5),
    distanceToCityCenterKm: z.number().min(0).max(500).default(12),
    nearbyProjectsScore: z.number().min(0).max(10).default(4),
    bedrooms: z.number().min(0).optional(),
    bathrooms: z.number().min(0).optional(),
    sqft: z.number().min(100).optional(),
  })
  .transform((payload) => ({
    ...payload,
    landAreaSqft: payload.landAreaSqft ?? payload.sqft ?? 5000,
    frontageFt: payload.frontageFt ?? 50,
    depthFt: payload.depthFt ?? 100,
  }));
