import Ajout from "@/components/admin/Ajout";
import Personne from "@/components/admin/Personne";
import Rythme from "@/components/admin/Rythme";
import type { Personne as Fiche } from "@/lib/admin";

export default function Personnes({ personnes, rythme, recharger }: { personnes: Fiche[]; rythme: string; recharger: () => Promise<void> }) {
  return (
    <>
      <Ajout recharger={recharger} />
      <Rythme rythme={rythme} recharger={recharger} />
      <h2 className="px-2 pt-3 font-rond text-xl font-bold">Espaces ouverts</h2>
      {!personnes.length && <p className="px-2 text-douce">Ajoute un premier CV pour ouvrir un espace.</p>}
      <ul className="space-y-3">
        {[...personnes].reverse().map((personne) => (
          <Personne key={personne.cle} personne={personne} recharger={recharger} />
        ))}
      </ul>
    </>
  );
}
