import { useState } from "react";
import { apiClient } from "../api/client";

export const usePrediction = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  const predict = async (formData: any) => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.post("/predict", formData);
      setData(response.data);
    } catch (requestError: any) {
      setError(
        requestError?.response?.data?.message ||
          "Prediction failed. Please review the input values."
      );
    } finally {
      setLoading(false);
    }
  };

  return { predict, loading, data, error };
};
