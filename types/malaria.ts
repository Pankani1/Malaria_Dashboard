// types/malaria.ts
// Domain types for the Ghana Malaria Intelligence Dashboard.
// These are higher-level business types used in the UI and API layer.
// Database row types are in types/database.ts.

// ─── Data Classification ─────────────────────────────────────────────────────
// MANDATORY: every metric displayed must carry one of these classifications.

export type DataClassification =
  | 'OBSERVED'    // Ghana surveillance reported data (raw field reports)
  | 'ESTIMATED'   // WHO/external estimated values
  | 'CALCULATED'  // Derived metrics (incidence rate, positivity, etc.)
  | 'PREDICTED';  // ML model forecast output

// ─── Geographic ──────────────────────────────────────────────────────────────

export interface GhanaRegion {
  id: string;
  name: string;
  code: string;          // ISO or GHS standard code
  capital?: string;
  population?: number;
  area_km2?: number;
}

export const GHANA_REGIONS = [
  'Ashanti',
  'Greater Accra',
  'Eastern',
  'Central',
  'Western',
  'Northern',
  'Upper East',
  'Upper West',
  'Volta',
  'Oti',
  'Western North',
  'Ahafo',
  'Bono',
  'Bono East',
  'Savannah',
  'North East',
] as const;

export type GhanaRegionName = typeof GHANA_REGIONS[number];

// ─── Data Provenance ─────────────────────────────────────────────────────────

export interface DataProvenance {
  source_name: string;
  organization: string;
  dataset_name: string;
  dataset_version?: string;
  source_url?: string;
  publication_date?: string;
  retrieval_date: string;
  data_period: string;        // e.g. "2018-2026"
  geographic_level: string;   // e.g. "Regional", "District", "National"
  data_type: DataClassification;
  methodology?: string;
  license?: string;
  limitations?: string;
}

// ─── Malaria Metrics ─────────────────────────────────────────────────────────

export interface MalariaSummary {
  period: string;             // e.g. "2026-07"
  region?: string;            // undefined = national aggregate
  reported_confirmed_cases: number | null;
  who_estimated_cases?: number;
  malaria_deaths: number | null;
  incidence_per_1000?: number;
  mortality_per_100k?: number;
  test_positivity_rate?: number;
  reporting_completeness?: number;
  classification: DataClassification;
  provenance: DataProvenance;
}

export interface MalariaTrendPoint {
  date: string;               // "YYYY-MM"
  cases: number;
  deaths?: number;
  rainfall_mm?: number;
  temp_c?: number;
  humidity_percent?: number;
  classification: DataClassification;
}

// ─── Forecasting ─────────────────────────────────────────────────────────────

export interface ForecastPoint {
  date: string;
  predicted_cases: number;
  lower_bound: number;
  upper_bound: number;
  risk_level: RiskLevel;
  classification: 'PREDICTED';
}

export interface ForecastResult {
  region: string;
  model_id: string;
  model_type: string;
  training_period: string;
  forecast_horizon_months: number;
  history: MalariaTrendPoint[];
  forecast: ForecastPoint[];
  metrics: ModelMetrics;
  generated_at: string;
}

// ─── ML Models ───────────────────────────────────────────────────────────────

export interface ModelMetrics {
  r2?: number;
  mae?: number;
  rmse?: number;
  mape?: number;
}

export interface ModelRun {
  id: string;
  model_type: string;
  dataset_version: string;
  training_period: string;
  features: string[];
  hyperparameters: Record<string, unknown>;
  metrics: ModelMetrics;
  created_at: string;
}

// ─── Risk / Anomaly ──────────────────────────────────────────────────────────

export type RiskLevel = 'Low' | 'Moderate' | 'High' | 'Severe';

export interface RegionRisk {
  region: string;
  population: number;
  cases: number;
  incidence_rate_per_100k: number;
  risk_level: RiskLevel;
  under_5_percentage: number;
  recommendation: string;
}

export interface Anomaly {
  id: string;
  region: string;
  period: string;
  observed_cases: number;
  expected_cases: number;
  z_score: number;
  deviation_percent: number;
  method: string;             // "z_score" | "rolling_mean" | "seasonal_baseline"
  severity: 'minor' | 'moderate' | 'major';
  description: string;        // Uses "potential anomaly detected" language
  detected_at: string;
}

// ─── Environmental ───────────────────────────────────────────────────────────

export interface EnvironmentalObservation {
  date: string;
  region?: string;
  rainfall_mm: number;
  temp_c: number;
  humidity_percent?: number;
  ndvi?: number;              // Normalized Difference Vegetation Index
  source: string;
  classification: DataClassification;
}

// ─── Data Source Registry ─────────────────────────────────────────────────────

export interface DataSource {
  id: string;
  slug: string;
  name: string;
  organization: string;
  data_type: string;
  geographic_coverage: string;
  temporal_coverage: string;
  last_updated?: string;
  last_retrieved?: string;
  source_url?: string;
  methodology?: string;
  license?: string;
  limitations?: string;
  classification: DataClassification;
}

// ─── API Response Wrappers ───────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  meta: {
    period?: string;
    region?: string;
    count?: number;
    generated_at: string;
  };
}

export interface PaginatedApiResponse<T> extends ApiResponse<T[]> {
  meta: ApiResponse<T[]>['meta'] & {
    page: number;
    per_page: number;
    total: number;
  };
}

// ─── Filter State ────────────────────────────────────────────────────────────

export interface DashboardFilters {
  region: string;           // "All Ghana" or specific region name
  startDate: string;        // "YYYY-MM"
  endDate: string;          // "YYYY-MM"
  indicator: string;        // "cases" | "deaths" | "incidence" etc.
  source?: string;          // data source slug
}
