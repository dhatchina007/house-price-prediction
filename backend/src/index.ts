import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import apiRouter from "./routes/api";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    success: true,
    name: "Global Land Valuation API",
    version: "2.0.0",
    message: "API is ready to estimate land value with location-aware heuristics.",
  });
});

app.use("/api", apiRouter);

const port = Number(process.env.PORT || 5000);

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
