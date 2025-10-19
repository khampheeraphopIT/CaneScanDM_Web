export interface PredictionResult {
  timestamp: string;
  disease: string;
  confidence: string;
  risk_level: string;
  province: string;
  temperature: number;
  humidity: number;
  rainfall: number;
  probabilities: { [key: string]: string };
  gradcam_path: string;
}