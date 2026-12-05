// types/database.ts
// Supabase Database type definitions.
// This represents the schema as understood by the TypeScript client.
// Run `npx supabase gen types typescript` to regenerate from live schema.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type DataClassification = 'OBSERVED' | 'ESTIMATED' | 'CALCULATED' | 'PREDICTED';
export type DataQualityStatus = 'valid' | 'warning' | 'invalid' | 'missing' | 'estimated';
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Database {
  public: {
    Tables: {
      // ── Existing tables (preserved) ─────────────────────────
      case_reports: {
        Row: {
          id: string;
          region: string;
          report_date: string;
          confirmed_cases: number;
          deaths: number;
          severity: 'low' | 'moderate' | 'high' | 'critical';
          notes: string | null;
          submitted_by: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['case_reports']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['case_reports']['Insert']>;
        Relationships: [];
      };
      alert_logs: {
        Row: {
          id: string;
          region: string;
          phone_number: string;
          risk_level: string;
          predicted_cases: number;
          message_body: string;
          status: 'sent' | 'failed' | 'pending';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['alert_logs']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['alert_logs']['Insert']>;
        Relationships: [];
      };
      diagnosis_logs: {
        Row: {
          id: string;
          label: 'parasitized' | 'uninfected';
          confidence: number;
          region: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['diagnosis_logs']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['diagnosis_logs']['Insert']>;
        Relationships: [];
      };
      patient_risk_logs: {
        Row: {
          id: string;
          age: number;
          region: string;
          fever: boolean;
          travel_history: boolean;
          bednet_use: boolean;
          risk_score: number;
          risk_level: 'low' | 'moderate' | 'high';
          top_factors: string[];
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['patient_risk_logs']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['patient_risk_logs']['Insert']>;
        Relationships: [];
      };
      drug_stocks: {
        Row: {
          id: string;
          region: string;
          facility_name: string;
          drug_name: string;
          stock_units: number;
          reorder_threshold: number;
          last_restocked: string | null;
          expiry_date: string | null;
          notes: string | null;
          updated_at: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['drug_stocks']['Row'], 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Database['public']['Tables']['drug_stocks']['Insert']>;
        Relationships: [];
      };
      interventions: {
        Row: {
          id: string;
          region: string;
          intervention_type: 'IRS' | 'bed_nets' | 'RDT' | 'vaccination' | 'training' | 'community_outreach';
          intervention_date: string;
          households_covered: number;
          beneficiaries: number;
          cost_usd: number;
          implementing_partner: string | null;
          status: 'planned' | 'ongoing' | 'completed';
          notes: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['interventions']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['interventions']['Insert']>;
        Relationships: [];
      };

      // ── New intelligence tables ──────────────────────────────
      profiles: {
        Row: {
          id: string;           // matches auth.users.id
          email: string | null;
          full_name: string | null;
          role: 'public' | 'analyst' | 'admin';
          organization: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'> & { created_at?: string; updated_at?: string };
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>;
        Relationships: [];
      };
      data_sources: {
        Row: {
          id: string;
          slug: string;
          name: string;
          organization: string;
          data_type: DataClassification;
          geographic_level: string;
          temporal_resolution: string;
          geographic_coverage: string;
          time_period_start: string | null;
          time_period_end: string | null;
          source_url: string | null;
          api_url: string | null;
          methodology: string | null;
          license: string | null;
          limitations: string | null;
          is_active: boolean;
          is_synthetic: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['data_sources']['Row'], 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string; updated_at?: string };
        Update: Partial<Database['public']['Tables']['data_sources']['Insert']>;
        Relationships: [];
      };
      data_imports: {
        Row: {
          id: string;
          source_id: string;
          import_status: ImportStatus;
          file_path: string | null;
          record_count: number | null;
          valid_count: number | null;
          warning_count: number | null;
          error_count: number | null;
          retrieval_date: string;
          data_period_start: string | null;
          data_period_end: string | null;
          notes: string | null;
          error_log: Json | null;
          created_by: string | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: Omit<Database['public']['Tables']['data_imports']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['data_imports']['Insert']>;
        Relationships: [];
      };
      regions: {
        Row: {
          id: string;
          name: string;
          code: string;
          capital: string | null;
          population_2021: number | null;
          area_km2: number | null;
          zone: string | null;    // "Northern", "Southern", "Middle"
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['regions']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['regions']['Insert']>;
        Relationships: [];
      };
      malaria_observations: {
        Row: {
          id: string;
          source_id: string;
          import_id: string | null;
          region_name: string;
          period: string;         // "YYYY-MM"
          period_year: number;
          period_month: number;
          reported_cases: number | null;
          confirmed_cases: number | null;
          suspected_cases: number | null;
          tested_cases: number | null;
          malaria_deaths: number | null;
          admissions: number | null;
          population: number | null;
          age_group: string | null;
          sex: string | null;
          parasite_species: string | null;
          reporting_completeness: number | null;
          classification: DataClassification;
          quality_status: DataQualityStatus;
          quality_notes: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['malaria_observations']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['malaria_observations']['Insert']>;
        Relationships: [{ foreignKeyName: 'malaria_observations_source_id_fkey'; columns: ['source_id']; isOneToOne: false; referencedRelation: 'data_sources'; referencedColumns: ['id'] }];
      };
      environmental_observations: {
        Row: {
          id: string;
          source_id: string;
          import_id: string | null;
          region_name: string | null;
          period: string;
          period_year: number;
          period_month: number;
          rainfall_mm: number | null;
          temp_min_c: number | null;
          temp_max_c: number | null;
          temp_mean_c: number | null;
          humidity_percent: number | null;
          ndvi: number | null;
          spatial_resolution: string | null;
          classification: DataClassification;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['environmental_observations']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['environmental_observations']['Insert']>;
        Relationships: [];
      };
      model_runs: {
        Row: {
          id: string;
          model_type: string;
          model_name: string;
          dataset_version: string;
          training_period_start: string;
          training_period_end: string;
          features: string[];
          hyperparameters: Json;
          metrics: Json;          // { r2, mae, rmse, mape }
          is_active: boolean;
          created_by: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['model_runs']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['model_runs']['Insert']>;
        Relationships: [];
      };
      predictions: {
        Row: {
          id: string;
          model_run_id: string;
          region_name: string;
          period: string;           // forecast period "YYYY-MM"
          predicted_cases: number;
          lower_bound: number | null;
          upper_bound: number | null;
          risk_level: string | null;
          classification: 'PREDICTED';
          generated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['predictions']['Row'], 'id' | 'generated_at'> & { id?: string; generated_at?: string };
        Update: Partial<Database['public']['Tables']['predictions']['Insert']>;
        Relationships: [{ foreignKeyName: 'predictions_model_run_id_fkey'; columns: ['model_run_id']; isOneToOne: false; referencedRelation: 'model_runs'; referencedColumns: ['id'] }];
      };
      anomalies: {
        Row: {
          id: string;
          region_name: string;
          period: string;
          observed_cases: number;
          expected_cases: number;
          z_score: number;
          deviation_percent: number;
          method: string;
          severity: 'minor' | 'moderate' | 'major';
          description: string;
          is_confirmed: boolean;
          confirmed_by: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['anomalies']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string };
        Update: Partial<Database['public']['Tables']['anomalies']['Insert']>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { is_staff: { Args: Record<PropertyKey, never>; Returns: boolean } };
    Enums: { [_ in never]: never };
  };
}
