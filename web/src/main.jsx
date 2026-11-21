import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./theme.css";

try {
  const saved = localStorage.getItem("coach_theme");
  if (saved) document.documentElement.dataset.theme = saved;
} catch { /* storage blocked: stay on the default dark theme */ }

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
