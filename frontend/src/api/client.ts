import type {
  Activity,
  ActivityCreate,
  CoachChatRequest,
  CoachChatResponse,
  CoachMessage,
  Discipline,
  DisciplineCreate,
  Event,
  EventCreate,
  HabitLog,
  HabitLogCreate,
  Plan,
  PlanGenerateRequest,
  PlannedSession,
  Week,
} from "./schema";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
  ) {
    super(`API error ${status}`);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const body = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    throw new ApiError(response.status, body);
  }
  return body as T;
}

export const api = {
  health: () =>
    request<{ status: "ok"; version: string; timestamp: string }>("/api/v1/health"),

  // Events
  getCurrentEvent: () => request<Event | null>("/api/v1/events/current"),
  createEvent: (data: EventCreate) =>
    request<Event>("/api/v1/events", { method: "POST", body: JSON.stringify(data) }),

  // Disciplines
  listDisciplines: (eventId: number) =>
    request<Discipline[]>(`/api/v1/events/${eventId}/disciplines`),
  createDiscipline: (eventId: number, data: DisciplineCreate) =>
    request<Discipline>(`/api/v1/events/${eventId}/disciplines`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Plans
  getActivePlan: () => request<Plan | null>("/api/v1/plans/active"),
  listPlanWeeks: (planId: number) => request<Week[]>(`/api/v1/plans/${planId}/weeks`),
  listPlanSessions: (planId: number, params?: { from_date?: string; to_date?: string }) => {
    const search = new URLSearchParams();
    if (params?.from_date) search.set("from_date", params.from_date);
    if (params?.to_date) search.set("to_date", params.to_date);
    const qs = search.toString();
    return request<PlannedSession[]>(`/api/v1/plans/${planId}/sessions${qs ? "?" + qs : ""}`);
  },
  generatePlan: (data: PlanGenerateRequest) =>
    request<Plan>("/api/v1/plans/generate", { method: "POST", body: JSON.stringify(data) }),

  // Coach
  coachChat: (data: CoachChatRequest) =>
    request<CoachChatResponse>("/api/v1/coach/chat", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getCoachMessages: (eventId: number) =>
    request<CoachMessage[]>(`/api/v1/coach/messages?event_id=${eventId}`),

  // Sessions
  getSession: (sessionId: number) => request<PlannedSession>(`/api/v1/sessions/${sessionId}`),
  listSessions: (params?: { from_date?: string; to_date?: string }) => {
    const qs = params
      ? "?" + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined) as string[][]).toString()
      : "";
    return request<PlannedSession[]>(`/api/v1/sessions${qs}`);
  },

  // Activities
  listActivities: (params?: { from_date?: string; to_date?: string; discipline_id?: number }) => {
    const search = new URLSearchParams();
    if (params?.from_date) search.set("from_date", params.from_date);
    if (params?.to_date) search.set("to_date", params.to_date);
    if (params?.discipline_id) search.set("discipline_id", String(params.discipline_id));
    const qs = search.toString();
    return request<Activity[]>(`/api/v1/activities${qs ? "?" + qs : ""}`);
  },
  createActivity: (data: ActivityCreate) =>
    request<Activity>("/api/v1/activities", { method: "POST", body: JSON.stringify(data) }),
  updateActivity: (id: number, data: Partial<ActivityCreate>) =>
    request<Activity>(`/api/v1/activities/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Habits
  listHabits: (params?: { from_date?: string; to_date?: string }) => {
    const search = new URLSearchParams();
    if (params?.from_date) search.set("from_date", params.from_date);
    if (params?.to_date) search.set("to_date", params.to_date);
    const qs = search.toString();
    return request<HabitLog[]>(`/api/v1/habits${qs ? "?" + qs : ""}`);
  },
  upsertHabit: (data: HabitLogCreate) =>
    request<HabitLog>("/api/v1/habits", { method: "POST", body: JSON.stringify(data) }),

  // Reset
  resetAll: () => request<{ deleted: boolean }>("/api/v1/reset", { method: "POST" }),

  // Strava
  stravaStatus: () => request<{ connected: boolean; athlete_id?: number; expires_at?: number }>("/api/v1/integrations/strava/status"),
  stravaSync: () => request<{ synced: number; total_fetched: number }>("/api/v1/integrations/strava/sync", { method: "POST" }),

  // Unassigned activities
  listUnassignedActivities: () => request<Activity[]>("/api/v1/activities/unassigned"),
};
