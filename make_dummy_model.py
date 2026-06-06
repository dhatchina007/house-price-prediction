import os
import onnx
from onnx import helper, TensorProto

# --------------------------------------------------------------
# 1️⃣  Build a minimal identity ONNX graph
# --------------------------------------------------------------
# Input tensor: name "input", shape [batch, features] (dynamic)
input_tensor = helper.make_tensor_value_info(
    name="input",
    elem_type=TensorProto.FLOAT,
    shape=["batch", "features"]
)

# Output tensor: name "output", same shape/type as input
output_tensor = helper.make_tensor_value_info(
    name="output",
    elem_type=TensorProto.FLOAT,
    shape=["batch", "features"]
)

# Identity node – simply forwards input to output
identity_node = helper.make_node(
    "Identity",
    inputs=["input"],
    outputs=["output"]
)

# Assemble the graph
graph = helper.make_graph(
    nodes=[identity_node],
    name="house_price_identity",
    inputs=[input_tensor],
    outputs=[output_tensor],
    initializer=[]
)

# Create the ModelProto (use opset 13 – works with onnxruntime‑web)
model = helper.make_model(
    graph,
    producer_name="dummy-onnx-generator",
    opset_imports=[helper.make_operatorsetid("", 13)]
)

# Verify the model is well‑formed
onnx.checker.check_model(model)

# --------------------------------------------------------------
# 2️⃣  Write the model to the exact backend path
# --------------------------------------------------------------
# repo_root = two levels up from this script (inner project root)
repo_root = os.path.abspath(os.path.join(__file__, "..", ".."))

target_dir = os.path.join(repo_root, "backend", "models")
os.makedirs(target_dir, exist_ok=True)

target_path = os.path.join(target_dir, "house_price_prediction.onnx")
onnx.save(model, target_path)

print(f"✅ Dummy ONNX model written to: {target_path}")
