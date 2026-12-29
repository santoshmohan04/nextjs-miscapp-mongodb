"use client";

import { useEffect } from "react";

type SwaggerRequest = { credentials?: RequestCredentials };
type SwaggerUI = {
  presets: { apis: unknown };
  (options: {
    url: string;
    dom_id: string;
    presets: unknown[];
    requestInterceptor: (request: SwaggerRequest) => SwaggerRequest;
  }): unknown;
};

export default function ApiDocsPage() {
  useEffect(() => {
    // Load Swagger UI script dynamically from CDN
    const script = document.createElement("script");
    script.src = "https://unpkg.com/swagger-ui-dist/swagger-ui-bundle.js";
    script.async = true;

    script.onload = () => {
      const swaggerUI = (window as Window & { SwaggerUIBundle?: SwaggerUI }).SwaggerUIBundle;
      if (!swaggerUI) return;
      swaggerUI({
        url: "/api/docs",
        dom_id: "#swagger-container",
        presets: [
          swaggerUI.presets.apis,
        ],
        requestInterceptor: (request) => {
          request.credentials = "include";
          return request;
        },
      });
    };

    document.body.appendChild(script);
  }, []);

  return (
    <>
      <link
        rel="stylesheet"
        href="https://unpkg.com/swagger-ui-dist/swagger-ui.css"
      />

      <div
        id="swagger-container"
        style={{
          width: "100%",
          minHeight: "100vh",
          background: "white",
        }}
      />
    </>
  );
}
