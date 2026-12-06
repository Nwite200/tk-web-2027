import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { ensureSampleAnalytics } from "./lib/analytics";
import "./styles.css";

// Seed the labelled demonstration analytics once so the admin console is useful on first run.
try {
  ensureSampleAnalytics();
} catch {
  // Analytics must never block application rendering.
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
