export interface IncidentMetadata {
  ticket_id: string;
  detected_issue: string;
  category: string;
  severity: string;
  confidence_score: number;
  municipality: string;
}

export interface Verification {
  image_matches_description: boolean;
  verification_confidence: number;
  notes: string;
}

export interface ContextAnalysis {
  summary: string;
  smart_observations: string[];
}

export interface DecisionEngine {
  urgency_score: number;
  priority_level: string;
  reasoning: string[];
  estimated_people_affected: string;
  community_impact: string;
  why_fix_now: string;
  estimated_community_benefit: string;
}

export interface PredictiveAi {
  predicted_escalation: string;
  risk_if_ignored: string;
  estimated_response_window: string;
}

export interface CityHealth {
  primary_sector: string;
  sector_health_change: string;
  overall_city_health_change: string;
}

export interface WorkOrder {
  assigned_department: string;
  recommended_action: string;
  required_equipment: string[];
  estimated_crew_size: string;
  estimated_repair_duration: string;
}

export interface CitizenGuidance {
  safe_to_remain_nearby: boolean;
  temporary_advice: string;
  status_message: string;
}

export interface AnalysisResult {
  incident_metadata: IncidentMetadata;
  verification: Verification;
  context_analysis: ContextAnalysis;
  decision_engine: DecisionEngine;
  predictive_ai: PredictiveAi;
  city_health: CityHealth;
  work_order: WorkOrder;
  citizen_guidance: CitizenGuidance;
}

export interface GpsCoordinates {
  latitude: number;
  longitude: number;
  address?: string;
}

export interface PresetIncident {
  key: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
  gps: GpsCoordinates;
  timestamp: string;
}
