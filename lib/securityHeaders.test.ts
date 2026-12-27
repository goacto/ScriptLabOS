import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SECURITY_HEADER_MAP, SECURITY_HEADERS } from "./securityHeaders";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function src(rel: string) {
  return readFileSync(resolve(root, rel), "utf8");
}

describe("OWASP security headers", () => {
  it("declares the five added headers plus report-only CSP", () => {
    expect(SECURITY_HEADER_MAP["X-Content-Type-Options"]).toBe("nosniff");
    expect(SECURITY_HEADER_MAP["X-Frame-Options"]).toBe("DENY");
    expect(SECURITY_HEADER_MAP["Referrer-Policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(SECURITY_HEADER_MAP["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=()"
    );
    expect(SECURITY_HEADER_MAP["Content-Security-Policy-Report-Only"]).toContain(
      "frame-ancestors 'none'"
    );
    expect(SECURITY_HEADERS).toHaveLength(5);
  });

  it("wires those headers in next.config for every path", () => {
    const config = src("next.config.mjs");
    expect(config).toContain("X-Content-Type-Options");
    expect(config).toContain("nosniff");
    expect(config).toContain("X-Frame-Options");
    expect(config).toContain("DENY");
    expect(config).toContain("Referrer-Policy");
    expect(config).toContain("strict-origin-when-cross-origin");
    expect(config).toContain("Permissions-Policy");
    expect(config).toContain("camera=(), microphone=(), geolocation=()");
    expect(config).toContain("Content-Security-Policy-Report-Only");
    expect(config).toContain('source: "/"');
    expect(config).toContain('source: "/:path*"');
    expect(config).toContain("async headers()");
  });
});
