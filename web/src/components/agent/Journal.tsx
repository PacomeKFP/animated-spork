import { Monogramme } from "@/components/ui/reperes";
import { dater } from "@/lib/agent";
import type { Agent, Offre } from "@/lib/donnees";
import { denombrer } from "@/lib/nombre";
import { STATUTS, useSuivi } from "@/lib/suivi";

type Props = Pick<Agent, "candidatures"> & { offres: Offre[]; ouvrirOffre: (id: string) => void };

export default function Journal({ candidatures, offres, ouvrirOffre }: Props) {
  const { suivi } = useSuivi();
  const vues = offres
    .flatMap((offre) => (candidatures[offre.id.slice(0, 8)] ? [{ offre, pages: candidatures[offre.id.slice(0, 8)] }] : []))
    .sort((a, b) => (b.pages.at(-1)?.date ?? 0) - (a.pages.at(-1)?.date ?? 0));
  return (
    <section className="carte space-y-3 p-5 lg:p-6">
      <h2 className="font-rond text-xl font-bold">Candidatures préparées</h2>
      {!vues.length && (
        <p className="text-douce text-pretty">Les formulaires que ton agent aura ouverts pour toi apparaîtront ici, avec ce qui a pu bloquer.</p>
      )}
      <ul className="-mx-2 space-y-0.5">
        {vues.map(({ offre, pages }) => {
          const { site, obstacle, date } = pages[pages.length - 1];
          return (
            <li key={offre.id}>
              <button type="button" onClick={() => ouvrirOffre(offre.id)} className="flex w-full gap-3 rounded-2xl p-2.5 text-left transition hover:bg-voile">
                <Monogramme nom={offre.entreprise} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{offre.titre}</span>
                  <span className="block text-sm text-douce">
                    {offre.entreprise}, {site}, {denombrer(pages.length, "page")}, {dater(date)}
                  </span>
                  {obstacle && <span className="block text-sm text-argile-encre">Bloqué par : {obstacle}</span>}
                </span>
                <span className="self-start rounded-full bg-voile px-2.5 py-1 text-[0.8125rem] whitespace-nowrap">{STATUTS[suivi[offre.id] ?? "etudier"]}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
