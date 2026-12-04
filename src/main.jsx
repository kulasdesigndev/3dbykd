import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "../style.css";

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register(new URL("./sw.js", document.baseURI))
      .catch((error) => console.error("Could not register the website cache worker.", error));
  });
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
