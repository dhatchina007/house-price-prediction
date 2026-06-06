import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType
import os

# Example dataset
data = {
    "area": [1000, 1200, 1500, 1800, 2000],
    "bedrooms": [2, 2, 3, 3, 4],
    "age": [5, 10, 3, 8, 2],
    "price": [200000, 220000, 300000, 350000, 400000]
}

df = pd.DataFrame(data)

X = df[["area", "bedrooms", "age"]]
y = df["price"]

# Train model
model = LinearRegression()
model.fit(X, y)

# Convert to ONNX
initial_type = [('float_input', FloatTensorType([None, 3]))]

onnx_model = convert_sklearn(model, initial_types=initial_type)

# Create models folder
os.makedirs("models", exist_ok=True)

# Save ONNX file
with open("models/house_price_prediction.onnx", "wb") as f:
    f.write(onnx_model.SerializeToString())

print("Model exported successfully!")
