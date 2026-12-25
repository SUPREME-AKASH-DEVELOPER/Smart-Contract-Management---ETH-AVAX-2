import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource-variable/albert-sans";
import "@fontsource/young-serif";
import "@fontsource/kalam/400.css";
import { Pages } from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <Pages />
  </BrowserRouter>,
);
