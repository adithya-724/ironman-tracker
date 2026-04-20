import type { paths } from "./schema";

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

type HealthResponse = paths["/api/v1/health"]["get"]["responses"][200]["content"]["application/json"];

export const api = {
  health: (): Promise<HealthResponse> => request<HealthResponse>("/api/v1/health"),
};
