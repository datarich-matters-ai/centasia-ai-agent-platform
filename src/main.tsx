import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Toaster } from "sonner";
import { LanguageProvider } from "@/contexts/language-context";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <LanguageProvider>
      <App />
      <Toaster position="top-right" richColors />
    </LanguageProvider>
  </BrowserRouter>
);
