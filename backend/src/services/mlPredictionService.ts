import { getModelMetadata, hasModel, loadModel, runModel } from "../utils/onnxModel";

type ModelInput = {
  landAreaSqft: number;
  latitude: number;
  longitude: number;
  country?: string;
  zoning: string;
  borough?: string;
};

const encode = (input: ModelInput) => {
  const metadata = getModelMetadata();
  if (!metadata) {
    return null;
  }

  const countries = metadata.schema.countries || [];
  const boroughs = metadata.schema.boroughs || [];
  const zonings = metadata.schema.zonings || [];
  const grossArea = Math.max(input.landAreaSqft * 0.72, 200);

  const vector = [
    Math.log1p(Math.max(input.landAreaSqft, 1)),
    Math.log1p(grossArea),
    input.latitude,
    input.longitude,
    Math.max(input.landAreaSqft, 1) / grossArea,
    Math.sin(Math.PI),
    Math.cos(Math.PI),
  ];

  vector.push(...countries.map((item) => (item === (input.country || "") ? 1 : 0)));
  vector.push(...boroughs.map((item) => (item === (input.borough || "") ? 1 : 0)));
  vector.push(...zonings.map((item) => (item === input.zoning ? 1 : 0)));

  if (vector.length !== metadata.featureCount) {
    return null;
  }

  return vector;
};

export const predictWithMlModel = async (input: ModelInput) => {
  if (!hasModel()) {
    return null;
  }

  await loadModel();
  const vector = encode(input);
  if (!vector) {
    return null;
  }

  const prediction = await runModel(vector);
  if (prediction === null) {
    return null;
  }

  return Math.round(Math.expm1(prediction));
};

export const getMarketSummaryMatch = (locationLabel: string) => {
  const metadata = getModelMetadata();
  const marketSummary = metadata?.marketSummary || {};
  const normalized = locationLabel.toLowerCase();

  for (const [key, value] of Object.entries(marketSummary)) {
    if (normalized.includes(key)) {
      return value;
    }
  }

  return null;
};
