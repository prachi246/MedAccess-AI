// Core shared types for MedAccess.

export interface FeatureAssessment {
  name: string;
  status: string;
  applicable: boolean;
  score: number | null;
  confidence: string;
  observation: string;
  reasoning: string;
  recommendation: string;
}

export interface AnalysisRecord {
  analysis_id: string;
  user_id: string;
  packaging_type: string;
  image_url: string;
  overall_score: number | null;
  classification: string;
  summary: string;
  features: FeatureAssessment[];
  positive_features: string[];
  accessibility_challenges: string[];
  recommendations: string[];
  included_features: string[];
  excluded_features: string[];
  analysis_timestamp: number;
  analysis_date: string;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export type PackagingType =
  | 'Medicine Bottle'
  | 'Blister Pack'
  | 'Medicine Strip'
  | 'Medicine Box'
  | 'Other';

export const PACKAGING_TYPES: PackagingType[] = [
  'Medicine Bottle',
  'Blister Pack',
  'Medicine Strip',
  'Medicine Box',
  'Other',
];
