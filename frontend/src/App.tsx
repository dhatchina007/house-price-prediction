import "./App.css";
import { SearchForm } from "./components/SearchForm";

function App() {
  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Global Land Intelligence</p>
          <h1>Advanced land valuation, designed for worldwide inputs.</h1>
          <p className="hero-text">
            Estimate land value with location, zoning, access, utilities,
            terrain, and market pressure signals. The model is global-ready,
            but still depends on the quality of the local details you provide.
          </p>
        </div>
        <div className="hero-badge-grid">
          <article className="hero-badge">
            <span>Location aware</span>
            <strong>Region-adjusted baseline pricing</strong>
          </article>
          <article className="hero-badge">
            <span>Decision support</span>
            <strong>Confidence score and valuation band</strong>
          </article>
          <article className="hero-badge">
            <span>Market context</span>
            <strong>Optional live web insight feed</strong>
          </article>
        </div>
      </section>

      <SearchForm />
    </main>
  );
}

export default App;
