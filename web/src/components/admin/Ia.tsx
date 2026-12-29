import { cn } from "cn";
import { Cpu, KeyRound, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Champ, Choix } from "@/components/ui/champs";
import { type Ia as Reglage, useAction } from "@/lib/admin";
import { enOptions } from "@/lib/options";
import { appeler } from "@/lib/session";

const MOTEURS = [
  {
    cle: "interne",
    Icone: Cpu,
    nom: "Modèle interne sur Modal",
    detail: "Gemma 4 26B, mélange d'experts en 4 bits, sur un petit GPU L4. Il traite 12 demandes à la fois et s'éteint après 30 secondes sans demande.",
  },
  { cle: "api", Icone: KeyRound, nom: "API avec ma clé", detail: "Toute API au format OpenAI : OpenRouter, Mistral, OpenAI et d'autres." },
] as const;
const QUANTITES = enOptions({ 30: "30 offres", 50: "50 offres", 80: "80 offres", 120: "120 offres", 200: "200 offres" });

function Moteurs({ actif, choisir }: { actif: string; choisir: (moteur: Reglage["moteur"]) => void }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {MOTEURS.map(({ cle, Icone, nom, detail }) => (
        <button
          key={cle}
          type="button"
          aria-pressed={cle === actif}
          onClick={() => choisir(cle)}
          className={cn(
            "flex flex-col items-start rounded-3xl p-5 text-left transition",
            cle === actif ? "bg-lilas-pale ring-2 ring-lilas" : "bg-voile/60 hover:bg-voile",
          )}
        >
          <Icone className="mb-3 size-6 text-lilas-encre" aria-hidden />
          <span className="block font-rond text-lg font-bold">{nom}</span>
          <span className="mt-1 block text-sm text-douce">{detail}</span>
        </button>
      ))}
    </div>
  );
}

function ChampsApi({ ia, modifier }: { ia: Reglage; modifier: (morceau: Partial<Reglage>) => void }) {
  const aide = ia.cle_presente ? "Une clé est enregistrée. Laisse vide pour la garder." : "Chiffrée sur le serveur et jamais réaffichée.";
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Champ nom="Adresse de l'API" valeur={ia.adresse} changer={(adresse) => modifier({ adresse })} />
      <Champ nom="Modèle" valeur={ia.modele} changer={(modele) => modifier({ modele })} aide="Le nom exact donné par le fournisseur." />
      <Champ nom="Clé d'API" type="password" valeur={ia.cle} changer={(cle) => modifier({ cle })} aide={aide} />
    </div>
  );
}

export default function Ia({ initiale, recharger }: { initiale: Reglage; recharger: () => Promise<void> }) {
  const [ia, setIa] = useState(initiale);
  const { occupe, message, lancer } = useAction();
  const modifier = (morceau: Partial<Reglage>) => setIa({ ...ia, ...morceau });
  const enregistrer = () =>
    lancer(async () => {
      await appeler("/api/admin/ia", "PUT", { ...ia, cle: ia.cle.trim() });
      modifier({ cle: "", cle_presente: ia.cle_presente || !!ia.cle });
      await recharger();
      if (ia.moteur === "interne") return "Réglages enregistrés.";
      await appeler("/api/admin/ia/essai", "POST");
      return "Réglages enregistrés. Le modèle répond.";
    });
  return (
    <section className="carte space-y-6 p-6">
      <div>
        <h2 className="font-rond text-2xl font-bold">Modèle d'IA</h2>
        <p className="mt-1 text-douce">Il met le CV en forme et écrit les textes. Le tri, les notes et les points de vigilance sont calculés sans lui.</p>
      </div>
      <Moteurs actif={ia.moteur} choisir={(moteur) => modifier({ moteur })} />
      {ia.moteur === "api" && <ChampsApi ia={ia} modifier={modifier} />}
      <div className="max-w-xs">
        <Choix
          nom="Offres retenues par recherche"
          options={QUANTITES}
          valeur={String(ia.maximum)}
          changer={(maximum) => modifier({ maximum: Number(maximum) })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button disabled={occupe} onClick={enregistrer}>
          {occupe && <LoaderCircle className="animate-spin" />} {occupe ? "Vérification" : "Enregistrer"}
        </Button>
        <p role="status" className="text-sm text-douce">
          {message}
        </p>
      </div>
    </section>
  );
}
