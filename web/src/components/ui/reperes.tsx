import { cn } from "cn";
import type { ReactNode } from "react";

const TEINTES = ["bg-argile-pale text-argile-encre", "bg-lilas-pale text-lilas-encre", "bg-mousse-pale text-mousse-encre"];
const NIVEAUX = ["text-mousse", "text-argile", "text-lilas"];
const TOUR = 2 * Math.PI * 19;

const teinter = (nom: string) => TEINTES[[...nom].reduce((somme, lettre) => somme + lettre.charCodeAt(0), 0) % TEINTES.length];
const initiales = (nom: string) =>
  nom
    .split(/[\s-]+/)
    .filter((mot) => /^[\p{L}\d]/u.test(mot))
    .slice(0, 2)
    .map(([lettre]) => lettre.toUpperCase())
    .join("");

export function Monogramme({ nom, className }: { nom: string; className?: string }) {
  return (
    <span aria-hidden className={cn("grid size-11 flex-none place-items-center rounded-2xl font-rond text-[0.9375rem] font-bold", teinter(nom), className)}>
      {initiales(nom)}
    </span>
  );
}

export function Anneau({ score, rang, className }: { score: number; rang: number; className?: string }) {
  return (
    <span className={cn("relative grid size-11 flex-none place-items-center font-rond text-sm font-bold tabular-nums", className)}>
      <svg viewBox="0 0 44 44" aria-hidden className={cn("absolute inset-0 -rotate-90 fill-none stroke-current", NIVEAUX[rang])}>
        <circle cx="22" cy="22" r="19" strokeWidth="3.5" className="opacity-20" />
        <circle cx="22" cy="22" r="19" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${(TOUR * score) / 100} ${TOUR}`} />
      </svg>
      {score}
    </span>
  );
}

export function Puce({ children, genre = "voile" }: { children: ReactNode; genre?: "voile" | "argile" | "lilas" | "mousse" }) {
  const styles = {
    voile: "bg-voile text-douce",
    argile: "bg-argile-pale text-argile-encre",
    lilas: "bg-lilas-pale text-lilas-encre",
    mousse: "bg-mousse-pale text-mousse-encre",
  };
  return (
    <span className={cn("inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 text-[0.8125rem] [&_svg]:size-3.5", styles[genre])}>{children}</span>
  );
}
