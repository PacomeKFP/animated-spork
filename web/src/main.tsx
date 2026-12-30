import { type ComponentType, lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@/index.css";

const PAGES: Record<string, ComponentType> = {
  "/": lazy(() => import("@/components/Ouverture")),
  "/admin": lazy(() => import("@/components/admin/Admin")),
  "/tirage": lazy(() => import("@/components/editeur/Tirage")),
};
const Page = PAGES[location.pathname];
const racine = document.getElementById("root");
if (!racine) throw new Error("Élément racine introuvable");

createRoot(racine).render(
  <StrictMode>
    <Suspense>
      <Page />
    </Suspense>
  </StrictMode>,
);
