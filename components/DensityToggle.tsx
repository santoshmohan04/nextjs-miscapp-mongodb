"use client";

import { useEffect, useState } from "react";

export default function DensityToggle() {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("ui-density") === "compact";
    document.documentElement.setAttribute("data-density", saved ? "compact" : "comfortable");
    if (saved) {
      queueMicrotask(() => setCompact(true));
    }
  }, []);

  const toggle = () => {
    const next = !compact;
    setCompact(next);
    const value = next ? "compact" : "comfortable";
    localStorage.setItem("ui-density", value);
    document.documentElement.setAttribute("data-density", value);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-sm btn-outline-light"
      aria-pressed={compact}
      aria-label={`Switch to ${compact ? "comfortable" : "compact"} density`}
      title={`Density: ${compact ? "Compact" : "Comfortable"}`}
    >
      {compact ? "Compact" : "Comfort"}
    </button>
  );
}
