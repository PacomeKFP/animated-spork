import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@/index.css";

const Page = location.pathname.startsWith("/admin") ? lazy(() => import("@/components/admin/Admin")) : lazy(() => import("@/components/Ouverture"));
const racine = document.getElementById("root");
if (!racine) throw new Error("Élément racine introuvable");

createRoot(racine).render(
  <StrictMode>
    <Suspense>
      <Page />
    </Suspense>
  </StrictMode>,
);
