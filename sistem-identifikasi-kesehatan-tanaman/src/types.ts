export interface Annotation {
  label: string;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax] normalized to 0-1000
}

export interface DiagnosticResult {
  status: "SEHAT" | "SAKIT";
  confidence: number;
  plantName: string;
  diseaseName: string;
  symptoms: string[];
  description: string;
  recommendations: string[];
  annotations: Annotation[];
}

export interface HistoryItem {
  id: string;
  date: string;
  image: string; // Base64 or Object URL
  result: DiagnosticResult;
  dipMetrics?: {
    chlorophyllIndex: number;
    affectedRatio: number;
    averageR: number;
    averageG: number;
    averageB: number;
  };
}

export interface ProcessedStep {
  id: string;
  title: string;
  description: string;
  dataUrl: string;
}

export interface DIPMetrics {
  chlorophyllIndex: number;
  affectedRatio: number;
  averageR: number;
  averageG: number;
  averageB: number;
  histogram: {
    r: number[];
    g: number[];
    b: number[];
  };
}
