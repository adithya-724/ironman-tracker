// Auto-generated from the backend's OpenAPI schema by `pnpm gen:api`.
// This placeholder file will be overwritten the first time the generator runs.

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
}

export type components = Record<string, never>;
