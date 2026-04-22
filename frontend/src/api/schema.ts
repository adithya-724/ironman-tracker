// Auto-generated from the backend's OpenAPI schema by `pnpm gen:api`.
// This placeholder file covers v0.2 endpoints.

export interface paths {
  "/api/v1/health": {
    get: {
      responses: {
        200: {
          content: {
            "application/json": {
              status: "ok";
              version: string;
              timestamp: string;
            };
          };
        };
      };
    };
  };
  "/api/v1/events/current": {
    get: {
      responses: {
        200: {
          content: {
            "application/json": Event | null;
          };
        };
      };
    };
  };
  "/api/v1/events": {
    post: {
      requestBody: {
        content: {
          "application/json": EventCreate;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Event;
          };
        };
      };
    };
  };
  "/api/v1/events/{event_id}/disciplines": {
    get: {
      responses: {
        200: {
          content: {
            "application/json": Discipline[];
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          "application/json": DisciplineCreate;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Discipline;
          };
        };
      };
    };
  };
  "/api/v1/plans/active": {
    get: {
      responses: {
        200: {
          content: {
            "application/json": Plan | null;
          };
        };
      };
    };
  };
  "/api/v1/plans/generate": {
    post: {
      requestBody: {
        content: {
          "application/json": PlanGenerateRequest;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Plan;
          };
        };
      };
    };
  };
  "/api/v1/sessions": {
    get: {
      parameters: {
        query?: {
          from_date?: string;
          to_date?: string;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": PlannedSession[];
          };
        };
      };
    };
  };
  "/api/v1/activities": {
    get: {
      parameters: {
        query?: {
          from_date?: string;
          to_date?: string;
          discipline_id?: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Activity[];
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          "application/json": ActivityCreate;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Activity;
          };
        };
      };
    };
  };
  "/api/v1/habits": {
    get: {
      parameters: {
        query?: {
          from_date?: string;
          to_date?: string;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": HabitLog[];
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          "application/json": HabitLogCreate;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": HabitLog;
          };
        };
      };
    };
  };
}

export type components = Record<string, never>;

// --- Shared types ---

export interface Event {
  id: number;
  name: string;
  event_type: string;
  event_date: string;
  location: string | null;
  notes: string;
  created_at: string;
}

export interface EventCreate {
  name: string;
  event_type: string;
  event_date: string;
  location?: string;
  notes?: string;
}

export interface Discipline {
  id: number;
  event_id: number;
  name: string;
  unit: string;
  race_target_value: number;
  race_target_time_sec: number | null;
  order: number;
  color_hex: string;
  is_priority: boolean;
}

export interface DisciplineCreate {
  name: string;
  unit?: string;
  race_target_value?: number;
  order?: number;
  color_hex?: string;
  is_priority?: boolean;
}

export interface Plan {
  id: number;
  event_id: number;
  version: number;
  generated_at: string;
  generation_source: string;
  llm_model: string | null;
  user_constraints: string;
  is_active: boolean;
}

export interface PlanGenerateRequest {
  event_id: number;
  constraints?: Record<string, unknown>;
  provider?: string | null;
  api_key?: string | null;
  base_url?: string | null;
}

export interface PlannedSession {
  id: number;
  week_id: number;
  plan_id: number;
  scheduled_date: string;
  discipline_id: number | null;
  session_type: string;
  title: string;
  description: string;
  target_duration_sec: number | null;
  target_distance_m: number | null;
  target_rpe: number | null;
  is_skipped: boolean;
}

export interface Activity {
  id: number;
  discipline_id: number;
  planned_session_id: number | null;
  source: string;
  start_time: string;
  duration_sec: number;
  distance_m: number | null;
  avg_hr: number | null;
  max_hr: number | null;
  avg_pace_sec_per_km: number | null;
  tss: number | null;
  rpe: number | null;
  notes: string | null;
  exercises: string | null;
}

export interface ActivityCreate {
  discipline_id: number;
  planned_session_id?: number | null;
  source?: string;
  start_time?: string;
  duration_sec: number;
  distance_m?: number | null;
  avg_hr?: number | null;
  max_hr?: number | null;
  rpe?: number | null;
  notes?: string | null;
  exercises?: string | null;
}

export interface HabitLog {
  id: number;
  log_date: string;
  smoke_free: boolean | null;
  sleep_hours: number | null;
  weight_kg: number | null;
  mood: number | null;
  soreness: number | null;
  notes: string | null;
}

export interface HabitLogCreate {
  log_date: string;
  smoke_free?: boolean | null;
  sleep_hours?: number | null;
  weight_kg?: number | null;
  mood?: number | null;
  soreness?: number | null;
  notes?: string | null;
}

export interface Week {
  id?: number | null;
  plan_id: number;
  phase_id?: number | null;
  week_number: number;
  start_date: string;
  is_recovery?: boolean;
  target_volume_hours?: number | null;
  notes?: string | null;
}

export interface CoachMessage {
  id: number;
  event_id: number;
  role: "user" | "coach";
  content: string;
  created_at: string;
}

export interface CoachChatRequest {
  event_id: number;
  message: string;
  provider: string | null;
  api_key: string | null;
  base_url: string | null;
}

export interface CoachChatResponse {
  reply: string;
}
