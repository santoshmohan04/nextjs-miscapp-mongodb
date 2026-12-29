import type { Page } from "@playwright/test";

export interface PageTelemetry {
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
}

export function attachTelemetry(page: Page): PageTelemetry {
  const telemetry: PageTelemetry = {
    consoleErrors: [],
    pageErrors: [],
    failedRequests: [],
  };

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      telemetry.consoleErrors.push(msg.text());
    }
  });

  page.on("pageerror", (err) => {
    telemetry.pageErrors.push(err.message);
  });

  page.on("requestfailed", (req) => {
    telemetry.failedRequests.push(`${req.method()} ${new URL(req.url()).pathname}: ${req.failure()?.errorText || "failed"}`);
  });

  page.on("response", (res) => {
    if (res.status() >= 500) {
      telemetry.failedRequests.push(`${res.request().method()} ${new URL(res.url()).pathname}: HTTP ${res.status()}`);
    }
  });

  return telemetry;
}
