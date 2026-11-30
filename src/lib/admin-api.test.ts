import { describe, expect, it } from "vitest";
import { AdminApiError, getAdminApiError, resolveAdminApiBase } from "./admin-api";

describe("resolveAdminApiBase", () => {
  it("uses the page's loopback hostname for local cookie sessions", () => {
    expect(resolveAdminApiBase(undefined, "127.0.0.1")).toBe("http://127.0.0.1:3000/api/v1");
    expect(resolveAdminApiBase("http://localhost:3000/api/v1", "127.0.0.1")).toBe(
      "http://127.0.0.1:3000/api/v1",
    );
    expect(resolveAdminApiBase("http://127.0.0.1:3000/api/v1", "localhost")).toBe(
      "http://localhost:3000/api/v1",
    );
  });

  it("does not rewrite a production API host", () => {
    expect(resolveAdminApiBase("https://api.example.com/api/v1", "127.0.0.1")).toBe(
      "https://api.example.com/api/v1",
    );
  });
});

describe("getAdminApiError", () => {
  it("explains invalid credentials without exposing server details", () => {
    expect(getAdminApiError(new AdminApiError("Invalid credentials", 401))).toBe(
      "Adresse e-mail ou mot de passe incorrect.",
    );
  });
});
