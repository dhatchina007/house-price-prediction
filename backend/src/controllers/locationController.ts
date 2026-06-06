import { Request, Response } from "express";
import { searchLocations } from "../services/locationSearchService";

export const getLocationSuggestions = async (req: Request, res: Response) => {
  try {
    const query = String(req.query.q || "");
    const results = await searchLocations(query);
    res.json({
      success: true,
      results,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Location search failed.";

    res.status(400).json({
      success: false,
      message,
    });
  }
};
