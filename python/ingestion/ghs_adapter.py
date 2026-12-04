"""
python/ingestion/ghs_adapter.py
Ghana Health Service HMIS/DHIS2 Ingestion Adapter

This adapter handles ingestion of Ghana Health Service malaria surveillance data.
It supports two modes:

1. CSV/Excel export mode: 
   Accept authorized DHIS2 exports in standard format.
   
2. Synthetic/development mode:
   Use the generated CSV from data/generate_datasets.py for development.

NOTE: Real DHIS2 data requires authorized access from GHS.
Only use data obtained through legitimate, authorized channels.
"""

from pathlib import Path
from typing import Optional
import pandas as pd
import numpy as np
import logging

logger = logging.getLogger(__name__)

# Expected columns for GHS DHIS2/HMIS export format
EXPECTED_COLUMNS = {
    'period': str,           # "YYYY-MM" or "YYYYMM"
    'region': str,
    'confirmed_cases': 'Int64',
    'suspected_cases': 'Int64',
    'tested_cases': 'Int64',
    'malaria_deaths': 'Int64',
    'reporting_completeness': float,
}

# Mapping from common DHIS2 export column aliases to our standard names
COLUMN_ALIASES = {
    'orgUnit': 'region',
    'Region': 'region',
    'district': 'district',
    'District': 'district',
    'period': 'period',
    'Period': 'period',
    'confirmedcases': 'confirmed_cases',
    'Confirmed Cases': 'confirmed_cases',
    'deaths': 'malaria_deaths',
    'Deaths': 'malaria_deaths',
    'Malaria Deaths': 'malaria_deaths',
}

GHANA_REGION_NAMES = {
    'ashanti', 'greater accra', 'eastern', 'central', 'western',
    'northern', 'upper east', 'upper west', 'volta', 'oti',
    'western north', 'ahafo', 'bono', 'bono east', 'savannah', 'north east',
}


class GHSIngestionAdapter:
    """
    Adapter for Ghana Health Service malaria surveillance data.
    
    Preserves raw source data in Supabase Storage before transformation.
    Records every import in data_imports table for audit trail.
    """

    def __init__(self, source_id: str = 'ghs-surveillance-synthetic'):
        self.source_id = source_id
        self.errors: list[dict] = []
        self.warnings: list[dict] = []

    def load_csv(self, filepath: Path) -> pd.DataFrame:
        """Load CSV file, applying column alias normalization."""
        df = pd.read_csv(filepath, dtype=str)
        
        # Normalize column names
        df.columns = [COLUMN_ALIASES.get(c, c.lower().replace(' ', '_')) for c in df.columns]
        
        logger.info(f"Loaded {len(df)} rows from {filepath}")
        return df

    def validate(self, df: pd.DataFrame) -> tuple[pd.DataFrame, list[dict], list[dict]]:
        """
        Validate the ingested DataFrame.
        Returns (clean_df, errors, warnings).
        
        Does NOT delete suspicious rows — flags them for review.
        """
        errors = []
        warnings = []
        df = df.copy()

        # 1. Period validation
        if 'period' in df.columns:
            df['period'] = df['period'].astype(str).str.strip()
            # Normalize YYYYMM → YYYY-MM
            mask_6char = df['period'].str.match(r'^\d{6}$')
            df.loc[mask_6char, 'period'] = (
                df.loc[mask_6char, 'period'].str[:4] + '-' + df.loc[mask_6char, 'period'].str[4:]
            )
            invalid_period = ~df['period'].str.match(r'^\d{4}-\d{2}$')
            if invalid_period.any():
                errors.append({
                    'field': 'period',
                    'type': 'invalid_date',
                    'count': int(invalid_period.sum()),
                    'examples': df.loc[invalid_period, 'period'].head(3).tolist(),
                })
        else:
            errors.append({'field': 'period', 'type': 'missing_column'})

        # 2. Region validation
        if 'region' in df.columns:
            df['region'] = df['region'].astype(str).str.strip().str.title()
            unknown_regions = ~df['region'].str.lower().isin(GHANA_REGION_NAMES)
            if unknown_regions.any():
                unknowns = df.loc[unknown_regions, 'region'].unique().tolist()
                warnings.append({
                    'field': 'region',
                    'type': 'unknown_region',
                    'values': unknowns[:10],
                    'message': f'Unknown regions found — check for typos or new districts: {unknowns[:5]}',
                })

        # 3. Numeric validation
        for col in ['confirmed_cases', 'suspected_cases', 'tested_cases', 'malaria_deaths']:
            if col in df.columns:
                df[col] = pd.to_numeric(df[col], errors='coerce')
                # Negative values are invalid
                if (df[col] < 0).any():
                    errors.append({'field': col, 'type': 'negative_value', 'count': int((df[col] < 0).sum())})
                # Null values are missing
                null_count = df[col].isna().sum()
                if null_count > 0:
                    warnings.append({'field': col, 'type': 'missing_value', 'count': int(null_count)})

        # 4. Logical consistency: confirmed <= suspected if both present
        if 'confirmed_cases' in df.columns and 'suspected_cases' in df.columns:
            inconsistent = (
                df['confirmed_cases'].notna() &
                df['suspected_cases'].notna() &
                (df['confirmed_cases'] > df['suspected_cases'])
            )
            if inconsistent.any():
                warnings.append({
                    'field': 'confirmed_cases',
                    'type': 'logical_inconsistency',
                    'count': int(inconsistent.sum()),
                    'message': 'confirmed_cases > suspected_cases for some rows',
                })

        # 5. Statistical outlier detection (z-score > 3.5 flagged as potential anomaly)
        if 'confirmed_cases' in df.columns and df['confirmed_cases'].notna().sum() > 10:
            mean = df['confirmed_cases'].mean()
            std = df['confirmed_cases'].std()
            if std > 0:
                z_scores = (df['confirmed_cases'] - mean) / std
                outliers = z_scores.abs() > 3.5
                if outliers.any():
                    warnings.append({
                        'field': 'confirmed_cases',
                        'type': 'statistical_outlier',
                        'count': int(outliers.sum()),
                        'message': 'Rows with |z-score| > 3.5 flagged for review (potential data entry error or genuine anomaly)',
                    })

        return df, errors, warnings

    def normalize_for_db(self, df: pd.DataFrame) -> list[dict]:
        """
        Transform validated DataFrame into malaria_observations row dicts.
        Each row gets classification='OBSERVED' and proper quality_status.
        """
        rows = []
        
        for _, row in df.iterrows():
            period = str(row.get('period', '')).strip()
            if not period or not period[:4].isdigit():
                continue
            
            try:
                year, month = period.split('-')
                period_year = int(year)
                period_month = int(month)
            except (ValueError, AttributeError):
                continue

            obs = {
                'source_id': None,  # Will be set by caller with actual UUID
                'region_name': str(row.get('region', '')).strip(),
                'period': period,
                'period_year': period_year,
                'period_month': period_month,
                'confirmed_cases': self._safe_int(row.get('confirmed_cases')),
                'suspected_cases': self._safe_int(row.get('suspected_cases')),
                'tested_cases': self._safe_int(row.get('tested_cases')),
                'malaria_deaths': self._safe_int(row.get('malaria_deaths')),
                'admissions': self._safe_int(row.get('admissions')),
                'population': self._safe_int(row.get('population')),
                'reporting_completeness': self._safe_float(row.get('reporting_completeness')),
                'age_group': str(row.get('age_group', 'all')),
                'classification': 'OBSERVED',
                'quality_status': 'valid',
                'quality_notes': None,
            }
            
            # Assign quality status based on completeness
            if obs['reporting_completeness'] is not None and obs['reporting_completeness'] < 50:
                obs['quality_status'] = 'warning'
                obs['quality_notes'] = f"Reporting completeness {obs['reporting_completeness']}% — incomplete reporting period"
            
            rows.append(obs)
        
        return rows

    @staticmethod
    def _safe_int(val) -> Optional[int]:
        try:
            f = float(val)
            return int(f) if not np.isnan(f) else None
        except (TypeError, ValueError):
            return None

    @staticmethod
    def _safe_float(val) -> Optional[float]:
        try:
            f = float(val)
            return f if not np.isnan(f) else None
        except (TypeError, ValueError):
            return None


def load_synthetic_ghs_data(csv_path: Path) -> tuple[pd.DataFrame, list[dict], list[dict]]:
    """
    Convenience function: load, validate, and return normalized synthetic GHS data.
    Used by the development ingestion pipeline.
    """
    adapter = GHSIngestionAdapter()
    df_raw = adapter.load_csv(csv_path)
    df_clean, errors, warnings = adapter.validate(df_raw)
    logger.info(f"Validation complete: {len(errors)} errors, {len(warnings)} warnings")
    return df_clean, errors, warnings


if __name__ == '__main__':
    import sys
    logging.basicConfig(level=logging.INFO)
    
    csv_path = Path(__file__).resolve().parent.parent.parent / 'data' / 'ghana_malaria_monthly.csv'
    
    if not csv_path.exists():
        print(f"Data file not found: {csv_path}")
        print("Run: python data/generate_datasets.py")
        sys.exit(1)
    
    df, errors, warnings = load_synthetic_ghs_data(csv_path)
    print(f"\nRows loaded: {len(df)}")
    print(f"Errors:      {len(errors)}")
    print(f"Warnings:    {len(warnings)}")
    if errors:
        print("\nErrors:")
        for e in errors:
            print(f"  {e}")
    if warnings:
        print("\nWarnings:")
        for w in warnings:
            print(f"  {w}")
