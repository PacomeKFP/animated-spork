import { type Bloc, decouper } from "@/lib/annonce";
import type { Offre } from "@/lib/donnees";

function Rendu({ bloc }: { bloc: Bloc }) {
  if (bloc.type === "titre") return <h3 className="pt-5 text-lg font-rond font-bold text-balance first:pt-0">{bloc.contenu}</h3>;
  if (bloc.type !== "liste") return <p className="text-pretty">{bloc.contenu}</p>;
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-argile">
      {[...new Set(bloc.lignes)].map((ligne) => (
        <li key={ligne} className="pl-1">
          {ligne}
        </li>
      ))}
    </ul>
  );
}

export default function Annonce({ offre }: { offre: Offre }) {
  return (
    <div className="mx-auto max-w-3xl space-y-3 leading-relaxed">
      {decouper(offre.description).map((bloc, rang) => (
        <Rendu key={`${rang}-${bloc.type}`} bloc={bloc} />
      ))}
    </div>
  );
}
