import fs from "fs";
import path from "path";

type ModelMetadata = {
  featureCount: number;
  schema: {
    countries: string[];
    boroughs: string[];
    zonings: string[];
  };
  marketSummary?: Record<
    string,
    { city: string; region: string; country: string; medianSalePrice: number }
  >;
  trainingSource?: string;
};

type Ort = typeof import("onnxruntime-node");

let ort: Ort | null = null;
let session: import("onnxruntime-node").InferenceSession | null = null;
let metadata: ModelMetadata | null = null;

const modelPath = path.join(__dirname, "../../models/land_value_model.onnx");
const metadataPath = path.join(__dirname, "../../models/model_metadata.json");

export const loadModel = async () => {
  if (session || !fs.existsSync(modelPath) || !fs.existsSync(metadataPath)) {
    if (!metadata && fs.existsSync(metadataPath)) {
      metadata = JSON.parse(fs.readFileSync(metadataPath, "utf-8")) as ModelMetadata;
    }
    return;
  }

  metadata = JSON.parse(fs.readFileSync(metadataPath, "utf-8")) as ModelMetadata;
  ort = ort || (await import("onnxruntime-node"));
  session = await ort.InferenceSession.create(modelPath);
};

export const getModelMetadata = () => metadata;

export const hasModel = () => fs.existsSync(modelPath) && fs.existsSync(metadataPath);

export const runModel = async (input: number[]) => {
  await loadModel();
  if (!session) {
    return null;
  }

  if (!ort) {
    return null;
  }

  const tensor = new ort.Tensor("float32", Float32Array.from(input), [1, input.length]);
  const results = await session.run({ input: tensor });
  const outputName = session.outputNames[0];
  return Number(results[outputName].data[0]);
};
