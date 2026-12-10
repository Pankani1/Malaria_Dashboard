// lib/mlClient.ts
// Centralized ML Client for Next.js API Routes and Dashboard components.

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

export const GHANA_REGIONS = [
  'All Ghana',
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
];

export interface ForecastRequest {
  region: string;
  horizonMonths: number;
}

export interface HistoryPoint {
  date: string;
  cases: number;
  rainfall_mm: number;
  temp_c: number;
}

export interface ForecastPoint {
  date: string;
  predictedCases: number;
  lower: number;
  upper: number;
}

export interface ForecastResponse {
  region: string;
  classification: 'PREDICTED';
  data_is_synthetic: boolean;
  history: HistoryPoint[];
  forecast: ForecastPoint[];
  model: string;
  training_period: string;
  metrics: {
    test: { mae: number; rmse: number; mape: number | null };
    test_period: string;
    validation_mae_by_model: Record<string, number>;
    interval_level: number;
    interval_test_coverage: number;
  };
}

export interface RegionRiskItem {
  region: string;
  population: number;
  cases: number;
  incidence_rate_per_100k: number;
  risk_level: string;
  under_5_percentage: number;
  recommendation: string;
}

export interface RiskAssessmentResponse {
  regions: RegionRiskItem[];
  high_risk_count: number;
  total_national_cases: number;
}

export interface RiskRequest {
  age: number;
  fever: boolean;
  travelHistory: boolean;
  bednetUse: boolean;
  region: string;
}

export interface RiskResponse {
  riskScore: number;
  riskLevel: 'low' | 'moderate' | 'high';
  topFactors: string[];
}

export interface ClassifyRequest {
  imageBase64: string;
}

export interface ClassifyResponse {
  label: 'parasitized' | 'uninfected';
  confidence: number;
}

function authHeaders(): Record<string, string> {
  const key = process.env.ML_SERVICE_API_KEY;
  return { 'Content-Type': 'application/json', ...(key ? { 'X-API-Key': key } : {}) };
}

async function postJSON<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${ML_SERVICE_URL}${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`ML service error ${res.status}: ${text}`);
  }

  return res.json() as Promise<T>;
}

async function getJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${ML_SERVICE_URL}${path}`, {
    method: 'GET',
    headers: authHeaders(),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`ML service error ${res.status}: ${text}`);
  }

  return res.json() as Promise<T>;
}

export const mlClient = {
  forecast: (req: ForecastRequest) => postJSON<ForecastResponse>('/forecast', req),
  getRiskAssessment: () => getJSON<RiskAssessmentResponse>('/risk'),
  risk: (req: RiskRequest) => postJSON<RiskResponse>('/risk', req),
  classify: (req: ClassifyRequest) => postJSON<ClassifyResponse>('/classify', req),
};
