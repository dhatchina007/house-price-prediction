import { z } from "zod";

export const predictionSchema = z.object({
  bedrooms: z.number().min(1),
  bathrooms: z.number().min(1),
  sqft: z.number().min(100),
  location: z.string().min(2),
});