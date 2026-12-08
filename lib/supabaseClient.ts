// lib/supabaseClient.ts
// Singleton Supabase client for the Ghana Malaria Dashboard

import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Shares the cookie session set at /login, so row-level security sees the signed-in user.
export const supabase = createBrowserClient(supabaseUrl, supabaseAnonKey);

// ─── Database Types ───────────────────────────────────────────────────────────

export interface CaseReport {
  id?: string;
  region: string;
  report_date: string;
  confirmed_cases: number;
  deaths: number;
  severity: 'low' | 'moderate' | 'high' | 'critical';
  notes?: string;
  submitted_by?: string;
  created_at?: string;
}

export interface AlertLog {
  id?: string;
  region: string;
  phone_number: string;
  risk_level: string;
  predicted_cases: number;
  message_body: string;
  status: 'sent' | 'failed' | 'pending';
  created_at?: string;
}

export interface DiagnosisLog {
  id?: string;
  label: 'parasitized' | 'uninfected';
  confidence: number;
  region?: string;
  notes?: string;
  created_at?: string;
}

export interface PatientRiskLog {
  id?: string;
  age: number;
  region: string;
  fever: boolean;
  travel_history: boolean;
  bednet_use: boolean;
  risk_score: number;
  risk_level: 'low' | 'moderate' | 'high';
  top_factors: string[];
  created_at?: string;
}

export interface DrugStock {
  id?: string;
  region: string;
  facility_name: string;
  drug_name: string;
  stock_units: number;
  reorder_threshold: number;
  last_restocked?: string;
  expiry_date?: string;
  notes?: string;
  updated_at?: string;
  created_at?: string;
}

export interface Intervention {
  id?: string;
  region: string;
  intervention_type: 'IRS' | 'bed_nets' | 'RDT' | 'vaccination' | 'training' | 'community_outreach';
  intervention_date: string;
  households_covered: number;
  beneficiaries: number;
  cost_usd: number;
  implementing_partner?: string;
  status: 'planned' | 'ongoing' | 'completed';
  notes?: string;
  created_at?: string;
}
