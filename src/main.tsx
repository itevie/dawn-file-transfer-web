import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import AllUtilities from "./dawn-ui/AllUtilities.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AllUtilities />
    <App />
  </StrictMode>,
);
