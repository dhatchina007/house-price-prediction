import os
import onnxruntime as ort
import numpy as np

BASE_DIR = os.path.dirname(__file__)
model_path = os.path.join(BASE_DIR, "models", "house_price_prediction.onnx")

assert os.path.isfile(model_path), f"Model not found: {model_path}"

session = ort.InferenceSession(model_path)

input_name = session.get_inputs()[0].name

sample = np.array([[1200, 3, 2, 1, 10]], dtype=np.float32)

result = session.run(None, {input_name: sample})

print("Predicted House Price:", result[0])