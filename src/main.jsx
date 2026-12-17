import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

// Preserve the already rendered hero when React takes over the static page.
const image = document.querySelector("a.hero__film img");
const initialCover = image?.currentSrc.startsWith("data:image/avif;") && image.naturalWidth
  ? { key: image.getAttribute("src"), src: image.currentSrc } : null;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App initialCover={initialCover} />
  </StrictMode>,
);
