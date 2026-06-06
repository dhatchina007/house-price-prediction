import { Router } from "express";
import { getLocationSuggestions } from "../controllers/locationController";
import { getPrediction } from "../controllers/predictionController";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ success: true, status: "ok" });
});

router.get("/locations", getLocationSuggestions);
router.post("/predict", getPrediction);

export default router;
