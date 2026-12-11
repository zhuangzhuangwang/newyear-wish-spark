import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { App } from "./App";
import "./style.css";

const root = document.getElementById("root");
if (!root) throw new Error("WishSpark root element is missing.");

if (root.dataset.prerendered === "true" && window.location.pathname === "/") {
  hydrateRoot(root, <StrictMode><App initialDate={root.dataset.prerenderDate} /></StrictMode>);
} else {
  createRoot(root).render(<StrictMode><App /></StrictMode>);
}
