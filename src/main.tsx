import { createRoot } from "react-dom/client";
import App, { preloadBirthChart } from "./App";

const el = document.getElementById("root");
if (el) {
  // Keep the static initial layout visible until the default view is ready.
  preloadBirthChart()
    .catch(() => {})
    .then(() => {
      createRoot(el).render(<App />);
      el.removeAttribute("aria-busy");
    });
}
