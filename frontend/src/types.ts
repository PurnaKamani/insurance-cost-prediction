export type Sex = "female" | "male";
export type Region = "northeast" | "northwest" | "southeast" | "southwest";
export type RiskTier = "Low" | "Moderate" | "High";

export interface PredictionInput {
  age: number;
  sex: Sex;
  bmi: number;
  children: number;
  smoker: boolean;
  region: Region;
}

export interface PredictionResult {
  annual_charge: number;
  monthly_charge: number;
  risk_tier: RiskTier;
  dataset_average: number;
  delta_vs_average_pct: number;
  bmi_category: string;
  model_metrics: {
    r2: number;
    mae: number;
    rmse: number;
  };
}
