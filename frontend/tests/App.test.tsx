import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";

describe("App", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    global.fetch = fetchMock as unknown as typeof fetch;
    // Pre-complete the wizard so dashboard renders
    localStorage.setItem(
      "trainpath_wizard",
      JSON.stringify({
        event: { preset: "ironman_70.3", name: "Test Event", date: "2026-11-09", location: "" },
        disciplines: [{ name: "Run", unit: "km", target: "21.1", priority: true }],
        baseline: { Run: "10km comfortable" },
        constraints: { hoursPerWeek: "7", restDay: "Sunday", access: "", injuries: "" },
        hasKey: false,
      }),
    );
  });

  afterEach(() => {
    fetchMock.mockReset();
    localStorage.removeItem("trainpath_wizard");
  });

  it("renders dashboard with Today page", async () => {
    // Mock /health
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({ status: "ok", version: "0.1.0", timestamp: "2026-04-20T00:00:00Z" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    // Mock getCurrentEvent → null (no active event yet)
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(null), { status: 200, headers: { "Content-Type": "application/json" } }),
    );
    // Mock listSessions
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200, headers: { "Content-Type": "application/json" } }),
    );
    // Mock listActivities
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify([]), { status: 200, headers: { "Content-Type": "application/json" } }),
    );

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Trainpath/)).toBeInTheDocument();
      expect(screen.getByRole("heading", { name: /Today/ })).toBeInTheDocument();
      expect(screen.getByText(/NO ACTIVE EVENT/)).toBeInTheDocument();
    });
  });
});
