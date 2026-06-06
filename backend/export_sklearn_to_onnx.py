import os, numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.datasets import make_regression
from sklearn.model_selection import train_test_split
from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType
import onnx

# Synthetic data – replace with your own data if you have it
X, y = make_regression(n_samples=500, n_features=5, noise=0.1, random_state=42)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

reg = LinearRegression()
reg.fit(X_train, y_train)

# Convert to ONNX (input name "input")
feature_cnt = X.shape[1]
initial_type = [("input", FloatTensorType([None, feature_cnt]))]
onnx_model = convert_sklearn(reg, initial_types=initial_type, target_opset=13)
onnx.checker.check_model(onnx_model)

repo_root = os.path.abspath(os.path.join(__file__, "..", ".."))
target_path = os.path.join(repo_root, "backend", "models", "house_price_prediction.onnx")
os.makedirs(os.path.dirname(target_path), exist_ok=True)
onnx.save_model(onnx_model, target_path)

print(f"✅ Exported real ONNX model to: {target_path}")
print(f"   Feature count = {feature_cnt}")
