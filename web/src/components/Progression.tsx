import { cn } from "cn";
import { Check, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { ETAPES, type Etat } from "@/lib/admin";

const CLES = Object.keys(ETAPES) as (keyof typeof ETAPES)[];

function useDuree(depuis: number) {
  const [maintenant, avancer] = useState(() => Date.now() / 1000);
  useEffect(() => {
    const horloge = setInterval(() => avancer(Date.now() / 1000), 1000);
    return () => clearInterval(horloge);
  }, []);
  const secondes = Math.max(0, Math.round(maintenant - depuis));
  return secondes < 60 ? `${secondes} s` : `${Math.floor(secondes / 60)} min ${secondes % 60} s`;
}

function Etape({ nom, faite, active }: { nom: string; faite: boolean; active: boolean }) {
  return (
    <li className={cn("flex items-center gap-2 text-sm", !faite && !active && "text-douce")}>
      <span
        className={cn("grid size-6 flex-none place-items-center rounded-full ring-1 ring-trait [&_svg]:size-3.5", {
          "bg-mousse-pale text-mousse-encre ring-0": faite,
          "bg-argile-pale text-argile-encre ring-0": active,
        })}
      >
        {faite && <Check />}
        {active && <LoaderCircle className="animate-spin" />}
      </span>
      <span className={cn(active && "font-medium")}>{nom}</span>
    </li>
  );
}

export default function Progression({ etat, className }: { etat: Etat; className?: string }) {
  const duree = useDuree(etat.depuis ?? 0);
  const rang = CLES.indexOf(etat.etape as keyof typeof ETAPES);
  const part = etat.total ? etat.fait / etat.total : 0.35;
  return (
    <section aria-label="Préparation en cours" aria-live="polite" className={cn("rounded-3xl bg-papier/80 p-5 ring-1 ring-trait", className)}>
      <div className="mb-3.5 h-2 overflow-hidden rounded-full bg-voile">
        <span
          className="block h-full rounded-full bg-linear-to-r from-lilas to-argile transition-[width] duration-700"
          style={{ width: `${Math.max(4, ((rang + part) / CLES.length) * 100)}%` }}
        />
      </div>
      <ol className="flex flex-wrap gap-x-5 gap-y-2">
        {CLES.map((cle, position) => (
          <Etape key={cle} nom={ETAPES[cle]} faite={position < rang} active={position === rang} />
        ))}
      </ol>
      <p className="mt-3 text-sm text-douce">
        {etat.detail || "En cours"} · {duree}
      </p>
    </section>
  );
}
