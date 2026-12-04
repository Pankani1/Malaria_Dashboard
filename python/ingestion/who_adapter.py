"""
python/ingestion/who_adapter.py
WHO Malaria Data Ingestion Adapter

Handles WHO World Malaria Report data for Ghana.

Authoritative sources:
  - WHO Global Health Observatory (GHO) API: https://ghoapi.azureedge.net/api/
  - WHO World Malaria Report datasets: https://www.who.int/teams/global-malaria-programme
  - WHO Ghana malaria profile: https://www.who.int/countries/gha/

Data classification: ESTIMATED
WHO data represents modelled estimates, not direct surveillance counts.
Always store WHO data separately from GHS reported surveillance data.
"""

from pathlib import Path
from typing import Optional
import pandas as pd
import logging
import json

logger = logging.getLogger(__name__)

# WHO GHO API endpoint
WHO_GHO_BASE_URL = "https://ghoapi.azureedge.net/api"

# WHO malaria indicators for Ghana
# From: https://www.who.int/data/gho/data/themes/malaria
WHO_MALARIA_INDICATORS = {
    'MALARIA_ESTCASES': 'Estimated malaria cases',
    'MALARIA_ESTCASES_CI_LOW': 'Estimated malaria cases (low bound)',
    'MALARIA_ESTCASES_CI_HIGH': 'Estimated malaria cases (high bound)',
    'MALARIA_ESTDEATHS': 'Estimated malaria deaths',
    'MALARIA_ESTDEATHS_CI_LOW': 'Estimated malaria deaths (low bound)',
    'MALARIA_ESTDEATHS_CI_HIGH': 'Estimated malaria deaths (high bound)',
    'MALARIA_REPCASE': 'Reported malaria cases',
    'MALARIA_REPDEATHS': 'Reported malaria deaths',
    'MALARIA_INC': 'Malaria incidence per 1000 population at risk',
    'MALARIA_MORT': 'Malaria mortality rate per 100 000 population',
}

GHANA_ISO3 = 'GHA'


class WHODataAdapter:
    """
    Adapter for WHO Global Health Observatory malaria data.
    
    IMPORTANT: WHO estimated data must NEVER be mixed with GHS reported 
    surveillance data. Always use classification='ESTIMATED' for WHO data.
    
    WHO estimates use modelling approaches that can differ substantially
    from reported case counts. Both are valid for different analytic purposes.
    """
    
    def __init__(self):
        self.source_slug = 'who-world-malaria-report'
        
    def fetch_from_gho_api(self, indicator: str, country: str = GHANA_ISO3) -> Optional[pd.DataFrame]:
        """
        Fetch indicator data from WHO GHO OData API.
        
        API documentation: https://www.who.int/data/gho/info/gho-odata-api
        
        Returns None if the API is unavailable or returns no data.
        Always check return value before use.
        """
        try:
            import requests
            url = f"{WHO_GHO_BASE_URL}/{indicator}?$filter=SpatialDim eq '{country}'"
            response = requests.get(url, timeout=30)
            response.raise_for_status()
            
            data = response.json()
            records = data.get('value', [])
            
            if not records:
                logger.warning(f"No data returned for indicator {indicator}, country {country}")
                return None
            
            df = pd.DataFrame(records)
            logger.info(f"Fetched {len(df)} records for {indicator} / {country}")
            return df
            
        except Exception as e:
            logger.error(f"WHO GHO API error for {indicator}: {e}")
            return None
    
    def load_from_csv(self, filepath: Path) -> pd.DataFrame:
        """
        Load WHO data from a locally downloaded CSV file.
        
        Expected format from WHO World Malaria Report data portal:
        Country, Year, Indicator, Value, LowerBound, UpperBound, ...
        """
        df = pd.read_csv(filepath, dtype=str)
        df.columns = [c.strip().lower().replace(' ', '_') for c in df.columns]
        logger.info(f"Loaded {len(df)} WHO records from {filepath}")
        return df
    
    def normalize_for_db(self, df: pd.DataFrame, indicator_name: str) -> list[dict]:
        """
        Transform WHO data into malaria_observations rows.
        
        Key: classification is ALWAYS 'ESTIMATED' for WHO data.
        WHO data is annual (period_month = None or 0 for annual totals).
        """
        rows = []
        
        for _, row in df.iterrows():
            try:
                # Handle different column naming conventions
                year = int(row.get('TimeDim', row.get('year', 0)))
                value = row.get('NumericValue', row.get('value', None))
                
                if not year or value is None:
                    continue
                
                # Annual WHO data: store as period "YYYY-12" (year-end)
                period = f"{year}-12"
                
                obs = {
                    'source_id': None,  # Set by caller
                    'region_name': 'Ghana',  # WHO data is national level
                    'period': period,
                    'period_year': year,
                    'period_month': 12,
                    'classification': 'ESTIMATED',
                    'quality_status': 'valid',
                    'quality_notes': f'WHO {indicator_name} — modelled estimate',
                    'age_group': 'all',
                }
                
                # Map indicator to appropriate column
                if 'ESTCASES' in indicator_name and 'CI' not in indicator_name:
                    obs['confirmed_cases'] = self._safe_int(value)
                elif 'ESTDEATHS' in indicator_name and 'CI' not in indicator_name:
                    obs['malaria_deaths'] = self._safe_int(value)
                elif 'REPCASE' in indicator_name:
                    obs['reported_cases'] = self._safe_int(value)
                
                rows.append(obs)
                
            except (ValueError, TypeError) as e:
                logger.warning(f"Skipping row due to parsing error: {e}")
                continue
        
        return rows
    
    def create_example_who_csv(self, output_path: Path) -> None:
        """
        Create an example WHO data CSV structure for documentation.
        Shows the expected format for WHO WMR data imports.
        """
        example_data = {
            'Country': ['Ghana'] * 8,
            'ISO3': ['GHA'] * 8,
            'Year': [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022],
            'Indicator': ['MALARIA_ESTCASES'] * 8,
            'IndicatorName': ['Estimated malaria cases'] * 8,
            'Value': [10800000, 10200000, 9600000, 9100000, 8700000, 9300000, 8900000, 8500000],
            'LowerBound': [8100000, 7700000, 7200000, 6900000, 6600000, 7000000, 6700000, 6400000],
            'UpperBound': [14100000, 13300000, 12500000, 11900000, 11300000, 12100000, 11600000, 11100000],
            'DataType': ['ESTIMATED'] * 8,
            'Notes': ['WHO WMR 2023 — modelled estimate'] * 8,
        }
        df = pd.DataFrame(example_data)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(output_path, index=False)
        logger.info(f"Example WHO CSV written to {output_path}")

    @staticmethod
    def _safe_int(val) -> Optional[int]:
        try:
            return int(float(str(val).replace(',', '')))
        except (TypeError, ValueError):
            return None


def fetch_who_ghana_data() -> Optional[pd.DataFrame]:
    """
    Try to fetch Ghana malaria estimates from WHO GHO API.
    Returns None if unavailable (network issues, rate limiting, etc.)
    """
    adapter = WHODataAdapter()
    all_rows = []
    
    for indicator_code, indicator_name in list(WHO_MALARIA_INDICATORS.items())[:3]:
        df = adapter.fetch_from_gho_api(indicator_code)
        if df is not None:
            rows = adapter.normalize_for_db(df, indicator_code)
            all_rows.extend(rows)
    
    if all_rows:
        return pd.DataFrame(all_rows)
    return None


if __name__ == '__main__':
    import sys
    logging.basicConfig(level=logging.INFO)
    
    print("WHO Data Adapter — Ghana Malaria Intelligence Platform")
    print("=" * 60)
    print("\nAvailable WHO indicators:")
    for code, name in WHO_MALARIA_INDICATORS.items():
        print(f"  {code}: {name}")
    
    print("\nAttempting WHO GHO API fetch (requires internet)...")
    result = fetch_who_ghana_data()
    if result is not None:
        print(f"\nFetched {len(result)} rows from WHO GHO API")
        print(result.head())
    else:
        print("\nWHO API unavailable or returned no data.")
        print("For production: download WHO WMR data from:")
        print("  https://www.who.int/teams/global-malaria-programme/reports/world-malaria-report-2023")
        
        # Create example file
        example_path = Path('data/who_example_format.csv')
        WHODataAdapter().create_example_who_csv(example_path)
        print(f"\nExample CSV format written to: {example_path}")
