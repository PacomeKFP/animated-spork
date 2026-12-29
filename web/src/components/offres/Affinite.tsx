import { cn } from "cn";
import { Check, type LucideIcon, TriangleAlert } from "lucide-react";
import { Anneau } from "@/components/ui/reperes";
import { CRITERES, type Offre } from "@/lib/donnees";
import { niveau } from "@/lib/filtres";

const AUCUN_ECART = ["Aucun écart relevé entre l'annonce et le CV"];
const COULEURS = ["bg-argile", "bg-argile", "bg-lilas", "bg-mousse", "bg-mousse"];

function Criteres({ offre }: { offre: Offre }) {
  return (
    <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3.5 text-[0.9375rem]">
      {CRITERES.map(({ nom, poids }, rang) => (
        <div key={nom} className="contents">
          <dt>{nom}</dt>
          <dd className="h-2.5 overflow-hidden rounded-full bg-voile">
            <span className={cn("block h-full rounded-full", COULEURS[Math.round(offre.notes[rang])])} style={{ width: `${offre.notes[rang] * 25}%` }} />
          </dd>
          <dd className="text-right text-sm text-douce tabular-nums">
            {Math.round((offre.notes[rang] / 4) * poids)} / {poids}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Points({ titre, points, Icone, className }: { titre: string; points: string[]; Icone: LucideIcon; className: string }) {
  if (!points.length) return null;
  return (
    <section className={cn("rounded-3xl p-5", className)}>
      <h3 className="mb-3 font-rond font-bold">{titre}</h3>
      <ul className="space-y-2.5">
        {points.map((point) => (
          <li key={point} className="flex gap-3 leading-snug">
            <Icone className="mt-0.5 size-4 flex-none" aria-hidden />
            <span className="text-encre">{point}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Mots({ titre, mots, className }: { titre: string; mots: string[]; className: string }) {
  if (!mots.length) return null;
  return (
    <section>
      <h3 className="mb-2.5 font-rond font-bold">{titre}</h3>
      <ul className="flex flex-wrap gap-1.5 text-sm">
        {mots.map((mot) => (
          <li key={mot} className={cn("rounded-full px-3 py-1", className)}>
            {mot}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Affinite({ offre }: { offre: Offre }) {
  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <section className="flex items-center gap-5">
        <Anneau score={offre.score} rang={niveau(offre)} className="size-22 text-[1.75rem]" />
        <p className="text-lg leading-snug text-pretty">{offre.verdict}</p>
      </section>
      <Criteres offre={offre} />
      <div className="grid gap-3 xl:grid-cols-2">
        <Points titre="Points forts" points={offre.forces} Icone={Check} className="bg-mousse-pale text-mousse-encre" />
        <Points
          titre="Points de vigilance"
          points={offre.vigilance.length ? offre.vigilance : AUCUN_ECART}
          Icone={TriangleAlert}
          className="bg-argile-pale text-argile-encre"
        />
      </div>
      <div className="grid gap-7 xl:grid-cols-2">
        <Mots titre="Demandé et présent dans le CV" mots={offre.presents} className="bg-mousse-pale text-mousse-encre" />
        <Mots titre="Demandé et absent du CV" mots={offre.absents} className="bg-voile text-douce ring-1 ring-trait" />
      </div>
    </div>
  );
}
