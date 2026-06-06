from __future__ import annotations

from pathlib import Path
import requests


RAW_DIR = Path(__file__).resolve().parent / "data" / "raw"
RAW_DIR.mkdir(parents=True, exist_ok=True)

DATASETS = {
    "nyc_manhattan.xlsx": "https://www.nyc.gov/assets/finance/downloads/pdf/rolling_sales/rollingsales_manhattan.xlsx",
    "nyc_bronx.xlsx": "https://www.nyc.gov/assets/finance/downloads/pdf/rolling_sales/rollingsales_bronx.xlsx",
    "nyc_brooklyn.xlsx": "https://www.nyc.gov/assets/finance/downloads/pdf/rolling_sales/rollingsales_brooklyn.xlsx",
    "nyc_queens.xlsx": "https://www.nyc.gov/assets/finance/downloads/pdf/rolling_sales/rollingsales_queens.xlsx",
    "nyc_staten_island.xlsx": "https://www.nyc.gov/assets/finance/downloads/pdf/rolling_sales/rollingsales_statenisland.xlsx",
    "uk_price_paid_2025.csv": "https://price-paid-data.publicdata.landregistry.gov.uk/pp-2025.csv",
}


def download_file(name: str, url: str) -> None:
    target = RAW_DIR / name
    if target.exists():
        print(f"Skipping {name}, already downloaded.")
        return

    print(f"Downloading {name} from {url}")
    with requests.get(url, stream=True, timeout=120) as response:
        response.raise_for_status()
        with target.open("wb") as handle:
            for chunk in response.iter_content(chunk_size=1024 * 1024):
                if chunk:
                    handle.write(chunk)


def main() -> None:
    for name, url in DATASETS.items():
        download_file(name, url)


if __name__ == "__main__":
    main()
