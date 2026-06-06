import { useEffect, useState } from "react";
import { apiClient } from "../api/client";
import { MapPanel } from "./MapPanel";
import { usePrediction } from "../hooks/usePrediction";

const numberFields = [
  { key: "landAreaSqft", label: "Land area (sq ft)", min: 200, step: 100 },
  { key: "frontageFt", label: "Frontage (ft)", min: 10, step: 1 },
  { key: "depthFt", label: "Depth (ft)", min: 10, step: 1 },
  { key: "terrainGrade", label: "Terrain grade", min: 0, max: 10, step: 1 },
  { key: "crimeIndex", label: "Crime index", min: 0, max: 10, step: 1 },
  { key: "schoolScore", label: "School score", min: 0, max: 10, step: 1 },
  { key: "transitScore", label: "Transit score", min: 0, max: 10, step: 1 },
  { key: "demandIndex", label: "Demand index", min: 0, max: 10, step: 1 },
  {
    key: "populationGrowthPct",
    label: "Population growth %",
    min: -5,
    max: 15,
    step: 0.1,
  },
  {
    key: "distanceToCityCenterKm",
    label: "Distance to city center (km)",
    min: 0,
    max: 500,
    step: 0.5,
  },
  {
    key: "nearbyProjectsScore",
    label: "Nearby projects score",
    min: 0,
    max: 10,
    step: 1,
  },
];

const defaultForm = {
  location: "Bengaluru",
  country: "India",
  city: "Bengaluru",
  region: "Karnataka",
  latitude: undefined as number | undefined,
  longitude: undefined as number | undefined,
  landAreaSqft: 4800,
  frontageFt: 48,
  depthFt: 100,
  zoning: "residential",
  roadAccess: "arterial",
  utilityLevel: "full",
  terrainGrade: 2,
  floodRisk: "low",
  crimeIndex: 3,
  schoolScore: 8,
  transitScore: 7,
  demandIndex: 8,
  populationGrowthPct: 3.8,
  distanceToCityCenterKm: 9,
  nearbyProjectsScore: 7,
};

const formatUsd = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

const formatInr = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);

export const SearchForm = () => {
  const { predict, loading, data, error } = usePrediction();
  const [form, setForm] = useState(defaultForm);
  const [searchResults, setSearchResults] = useState<
    { displayName: string; latitude: number; longitude: number }[]
  >([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const valuationBandInr = data?.valuationBandInr;
  const valuationBandUsd = data?.valuationBand;
  const predictedLandValueInr =
    data?.predictedLandValueInr ??
    (typeof data?.predictedLandValue === "number" ? Math.round(data.predictedLandValue) : undefined);
  const predictedPricePerSqftInr =
    data?.predictedPricePerSqftInr ??
    (typeof data?.predictedPricePerSqft === "number" ? Math.round(data.predictedPricePerSqft) : undefined);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    predict(form);
  };

  const updateField = (key: string, value: string | number) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  useEffect(() => {
    const handle = window.setTimeout(async () => {
      if (!form.location || form.location.trim().length < 3) {
        setSearchResults([]);
        return;
      }

      setSearchLoading(true);
      try {
        const response = await apiClient.get("/locations", {
          params: { q: form.location },
        });
        setSearchResults(response.data.results || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
    }, 500);

    return () => window.clearTimeout(handle);
  }, [form.location]);

  const chooseLocation = (item: {
    displayName: string;
    latitude: number;
    longitude: number;
  }) => {
    setForm((current) => ({
      ...current,
      location: item.displayName,
      latitude: item.latitude,
      longitude: item.longitude,
    }));
    setSearchResults([]);
  };

  const resultSections = [
    {
      title: "Geocoded location",
      visible: Boolean(data?.geocoding),
      content: data?.geocoding ? (
        <>
          <p>{data.geocoding.displayName}</p>
          <p>
            {data.geocoding.latitude}, {data.geocoding.longitude}
          </p>
        </>
      ) : null,
    },
    {
      title: "Currency view",
      visible: Boolean(data?.currencyConversion),
      content: data?.currencyConversion ? (
        <>
          <p>
            Displaying values in INR using 1 USD = {data.currencyConversion.rate} INR
          </p>
          <p>Rate date: {data.currencyConversion.date}</p>
        </>
      ) : null,
    },
    {
      title: "Market calibration",
      visible: Boolean(data?.calibration),
      content: data?.calibration ? (
        <>
          <p>Anchor market: {data.calibration.anchorMarket}</p>
          <p>Urbanity: {data.calibration.anchorUrbanity}</p>
          <p>Mode: {data.calibration.calibrationMode}</p>
          <p>Distance to anchor: {data.calibration.distanceToAnchorKm ?? "n/a"} km</p>
        </>
      ) : null,
    },
    {
      title: "ML model",
      visible: Boolean(data?.modelSignals),
      content: data?.modelSignals ? (
        <>
          <p>Used trained ONNX model: {data.modelSignals.usedMlModel ? "yes" : "no"}</p>
          <p>
            ML estimated value:{" "}
            {data.modelSignals.mlEstimatedValue
              ? formatUsd(data.modelSignals.mlEstimatedValue)
              : "n/a"}
          </p>
          <p>
            Real market match:{" "}
            {data.modelSignals.realMarketMatch?.city
              ? `${data.modelSignals.realMarketMatch.city}, ${data.modelSignals.realMarketMatch.country}`
              : "none"}
          </p>
        </>
      ) : null,
    },
  ];

  return (
    <section className="workspace-grid">
      <form className="panel form-panel" onSubmit={handleSubmit}>
        <div className="panel-heading">
          <div>
            <p className="section-kicker">Parcel Inputs</p>
            <h2>Build a land valuation scenario</h2>
          </div>
          <button className="primary-button" type="submit" disabled={loading}>
            {loading ? "Estimating..." : "Estimate land value"}
          </button>
        </div>

        <div className="form-section">
          <div className="section-headline">
            <h3>Location profile</h3>
            <p>Search a parcel, city, suburb, or click directly on the map below.</p>
          </div>
          <div className="form-grid">
            <label className="full-span">
              <span>Location</span>
              <input
                value={form.location}
                onChange={(event) => updateField("location", event.target.value)}
                placeholder="City, district, suburb, or address hint"
              />
              {searchLoading ? <small>Searching places...</small> : null}
              {searchResults.length ? (
                <div className="search-results">
                  {searchResults.map((item) => (
                    <button
                      key={`${item.displayName}-${item.latitude}-${item.longitude}`}
                      className="search-result"
                      type="button"
                      onClick={() => chooseLocation(item)}
                    >
                      {item.displayName}
                    </button>
                  ))}
                </div>
              ) : null}
            </label>
            <label>
              <span>Country</span>
              <input
                value={form.country}
                onChange={(event) => updateField("country", event.target.value)}
              />
            </label>
            <label>
              <span>City</span>
              <input
                value={form.city}
                onChange={(event) => updateField("city", event.target.value)}
              />
            </label>
            <label className="full-span">
              <span>Region / state</span>
              <input
                value={form.region}
                onChange={(event) => updateField("region", event.target.value)}
              />
            </label>
          </div>
        </div>

        <div className="form-section">
          <div className="section-headline">
            <h3>Parcel and zoning</h3>
            <p>Define land dimensions, zoning category, access, and utility quality.</p>
          </div>
          <div className="form-grid">
            <label>
              <span>Zoning</span>
              <select
                value={form.zoning}
                onChange={(event) => updateField("zoning", event.target.value)}
              >
                <option value="residential">Residential</option>
                <option value="commercial">Commercial</option>
                <option value="industrial">Industrial</option>
                <option value="mixed_use">Mixed use</option>
                <option value="agricultural">Agricultural</option>
                <option value="hospitality">Hospitality</option>
              </select>
            </label>
            <label>
              <span>Road access</span>
              <select
                value={form.roadAccess}
                onChange={(event) =>
                  updateField("roadAccess", event.target.value)
                }
              >
                <option value="limited">Limited</option>
                <option value="local">Local</option>
                <option value="arterial">Arterial</option>
                <option value="highway">Highway</option>
              </select>
            </label>
            <label>
              <span>Utility coverage</span>
              <select
                value={form.utilityLevel}
                onChange={(event) =>
                  updateField("utilityLevel", event.target.value)
                }
              >
                <option value="basic">Basic</option>
                <option value="partial">Partial</option>
                <option value="full">Full</option>
              </select>
            </label>
            <label>
              <span>Flood risk</span>
              <select
                value={form.floodRisk}
                onChange={(event) => updateField("floodRisk", event.target.value)}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>
            {numberFields.slice(0, 3).map((field) => (
              <label key={field.key}>
                <span>{field.label}</span>
                <input
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={String(form[field.key as keyof typeof form])}
                  onChange={(event) =>
                    updateField(field.key, Number(event.target.value))
                  }
                />
              </label>
            ))}
          </div>
        </div>

        <div className="form-section">
          <div className="section-headline">
            <h3>Market and risk signals</h3>
            <p>These scores influence demand, accessibility, volatility, and confidence.</p>
          </div>
          <div className="form-grid">
            {numberFields.slice(3).map((field) => (
              <label key={field.key}>
                <span>{field.label}</span>
                <input
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={String(form[field.key as keyof typeof form])}
                  onChange={(event) =>
                    updateField(field.key, Number(event.target.value))
                  }
                />
              </label>
            ))}
          </div>
        </div>

        {error ? <p className="error-text">{error}</p> : null}

        <div className="map-block">
          <div className="map-block-header">
            <h3>Map and parcel search</h3>
            <p>Search above or click the map to set parcel coordinates.</p>
          </div>
          <MapPanel
            latitude={form.latitude}
            longitude={form.longitude}
            label={form.location}
            primaryValue={
              predictedLandValueInr
                ? formatInr(predictedLandValueInr)
                : undefined
            }
            secondaryValue={
              predictedPricePerSqftInr
                ? `${formatInr(predictedPricePerSqftInr)} / sq ft`
                : undefined
            }
            locationMeta={
              data?.geocoding?.displayName ||
              (form.latitude && form.longitude
                ? "Pinned parcel coordinates"
                : "Search a city, address, or suburb")
            }
            onPick={(latitude, longitude) => {
              setForm((current) => ({
                ...current,
                latitude,
                longitude,
              }));
            }}
          />
        </div>
      </form>

      <section className="panel results-panel">
        <div className="panel-heading">
          <div>
            <p className="section-kicker">Valuation Report</p>
            <h2>{data?.locationLabel || "Run an estimate to see the report"}</h2>
          </div>
          {data ? (
            <div className="confidence-pill">
              Confidence <strong>{data.confidenceScore}%</strong>
            </div>
          ) : null}
        </div>

        {data ? (
          <>
            <div className="metric-grid">
              <article className="metric-card">
                <span>Estimated land value</span>
                <strong>
                  {typeof predictedLandValueInr === "number"
                    ? formatInr(predictedLandValueInr)
                    : "Not available"}
                </strong>
                <small>
                  {typeof data?.predictedLandValue === "number"
                    ? `${formatUsd(data.predictedLandValue)} USD`
                    : ""}
                </small>
              </article>
              <article className="metric-card">
                <span>Price per sq ft</span>
                <strong>
                  {typeof predictedPricePerSqftInr === "number"
                    ? formatInr(predictedPricePerSqftInr)
                    : "Not available"}
                </strong>
                <small>
                  {typeof data?.predictedPricePerSqft === "number"
                    ? `${formatUsd(data.predictedPricePerSqft)} USD`
                    : ""}
                </small>
              </article>
              <article className="metric-card">
                <span>Valuation band</span>
                <strong>
                  {valuationBandInr
                    ? `${formatInr(valuationBandInr.low)} to ${formatInr(valuationBandInr.high)}`
                    : valuationBandUsd
                      ? `${formatUsd(valuationBandUsd.low)} to ${formatUsd(valuationBandUsd.high)}`
                      : "Not available"}
                </strong>
                <small>
                  {valuationBandUsd
                    ? `${formatUsd(valuationBandUsd.low)} to ${formatUsd(valuationBandUsd.high)} USD`
                    : ""}
                </small>
              </article>
            </div>

            <div className="story-card">
              <div>
                <p className="section-kicker">Assessment Summary</p>
                <h3>Why this parcel received this estimate</h3>
              </div>
              <p className="summary-text">{data.summary}</p>
            </div>

            <div className="detail-grid">
              {resultSections
                .filter((section) => section.visible)
                .map((section) => (
                  <div key={section.title} className="insight-card">
                    <h3>{section.title}</h3>
                    {section.content}
                  </div>
                ))}
            </div>

            <div className="factor-list">
              {data.factorBreakdown.map(
                (factor: { label: string; impact: number | string }) => (
                  <article key={factor.label} className="factor-row">
                    <span>{factor.label}</span>
                    <strong>{factor.impact}</strong>
                  </article>
                )
              )}
            </div>

            <div className="insight-card insight-stack">
              <h3>Model assumptions</h3>
              {data.assumptions.map((item: string) => (
                <p key={item}>{item}</p>
              ))}
            </div>

            <div className="insight-card insight-stack">
              <h3>Market insights</h3>
              {data.marketInsights.map(
                (item: { name: string; snippet?: string }, index: number) => (
                  <article key={`${item.name}-${index}`} className="news-card">
                    <strong>{item.name}</strong>
                    <p>{item.snippet || "No summary available."}</p>
                  </article>
                )
              )}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <p>
              Enter parcel details on the left to generate a global-ready land
              value estimate with a price range and supporting factors.
            </p>
          </div>
        )}
      </section>
    </section>
  );
};
