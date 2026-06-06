import { runModel } from "../utils/onnxModel";

export const predictHousePrice = async (data: any) => {
  const inputArray = [
    data.bedrooms,
    data.bathrooms,
    data.sqft,
  ];

  const result = await runModel(inputArray);

  return result;
};