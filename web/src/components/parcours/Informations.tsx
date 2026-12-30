import { useState } from "react";
import { FaitLu } from "@/components/parcours/Fait";
import RecitLu from "@/components/parcours/RecitLu";
import Onglets from "@/components/ui/onglets";
import type { Recit } from "@/lib/donnees";
import { corriger, THEMES } from "@/lib/parcours";

const VUES = { rangees: "Informations rangées", recits: "Récits d'origine" };

function Rangees({ recits }: { recits: Recit[] }) {
  const faits = recits.flatMap((recit) => recit.faits.map((fait, rang) => ({ recit, fait, rang })));
  if (!faits.length)
    return <p className="text-douce text-pretty">Tes informations apparaîtront ici, classées par thème, dès que tu auras raconté quelque chose.</p>;
  return Object.entries(THEMES).map(([cle, nom]) => {
    const groupe = faits.filter(({ fait }) => fait.theme === cle);
    if (!groupe.length) return null;
    return (
      <section key={cle}>
        <h3 className="px-2 pb-1 font-rond font-bold">{nom}</h3>
        <ul>
          {groupe.map(({ recit, fait, rang }) => (
            <FaitLu
              key={`${recit.id}-${rang}-${fait.nom}`}
              fait={fait}
              origine={recit.origine}
              changer={(nouveau) => corriger(recit, nouveau ? recit.faits.with(rang, nouveau) : recit.faits.toSpliced(rang, 1))}
            />
          ))}
        </ul>
      </section>
    );
  });
}

export default function Informations({ recits }: { recits: Recit[] }) {
  const [vue, choisir] = useState("rangees");
  return (
    <section className="carte space-y-5 p-5 lg:p-6">
      <Onglets nom="Mes informations" valeur={vue} options={VUES} choisir={choisir} />
      {vue === "rangees" && <Rangees recits={recits} />}
      {vue === "recits" && !recits.length && <p className="text-douce">Aucun récit pour le moment.</p>}
      {vue === "recits" && recits.toReversed().map((recit) => <RecitLu key={recit.id} recit={recit} />)}
    </section>
  );
}
