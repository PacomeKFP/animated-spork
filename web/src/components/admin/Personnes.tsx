import Ajout from "@/components/admin/Ajout";
import Personne from "@/components/admin/Personne";
import type { Personne as Fiche } from "@/lib/admin";

export default function Personnes({ personnes, recharger }: { personnes: Fiche[]; recharger: () => Promise<void> }) {
  return (
    <>
      <Ajout recharger={recharger} />
      <h2 className="px-2 pt-3 font-rond text-xl font-bold">Espaces ouverts</h2>
      {!personnes.length && <p className="px-2 text-douce">Aucun espace pour le moment. Ajoute un premier CV.</p>}
      <ul className="space-y-3">
        {[...personnes].reverse().map((personne) => (
          <Personne key={personne.cle} personne={personne} recharger={recharger} />
        ))}
      </ul>
    </>
  );
}
