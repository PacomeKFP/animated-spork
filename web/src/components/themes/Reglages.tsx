import { cn } from "cn";
import type { ReactNode } from "react";
import Couleur from "@/components/themes/Couleur";
import Decor from "@/components/themes/Decor";
import { Bascule, Choix, Curseur } from "@/components/ui/champs";
import { enOptions } from "@/lib/options";
import { POLICES, type Police } from "@/lib/polices";
import { type Axe, FORMES_DE_THEME, MESURES, type Mesure, PALETTES, type Style } from "@/lib/styles";

type Props = { style: Style; changer: (morceau: Partial<Style>) => void };

const LETTRES = Object.entries(POLICES).map(([cle, nom]) => ({ cle, nom, icone: <span style={{ fontFamily: `"CV ${cle}"`, fontSize: "1.2rem" }}>Aa</span> }));

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h3 className="font-rond font-bold">{titre}</h3>
      {children}
    </section>
  );
}

function Couleurs({ style, changer }: Props) {
  return (
    <Groupe titre="Couleurs">
      <div className="flex flex-wrap gap-2.5">
        {PALETTES.map(({ nom, teinte, accent }) => (
          <button
            key={nom}
            type="button"
            title={nom}
            aria-label={nom}
            onClick={() => changer({ teinte, accent })}
            className={cn(
              "size-9 rounded-full ring-1 ring-black/10 transition hover:scale-110",
              teinte === style.teinte && accent === style.accent && "outline-2 outline-offset-2 outline-argile",
            )}
            style={{ background: `linear-gradient(135deg, ${teinte} 50%, ${accent} 50%)` }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Couleur nom="Principale" valeur={style.teinte} changer={(teinte) => changer({ teinte })} />
        <Couleur nom="Accent" valeur={style.accent} changer={(accent) => changer({ accent })} />
        <Couleur clair nom="Papier" valeur={style.papier} changer={(papier) => changer({ papier })} />
      </div>
    </Groupe>
  );
}

function Lettres({ style, changer }: Props) {
  return (
    <Groupe titre="Lettres">
      <div className="grid gap-4 sm:grid-cols-2">
        <Choix nom="Titres" valeur={style.titrage} options={LETTRES} changer={(titrage) => changer({ titrage: titrage as Police })} />
        <Choix nom="Texte" valeur={style.police} options={LETTRES} changer={(police) => changer({ police: police as Police })} />
      </div>
      <Bascule nom="Titres de rubrique en capitales" actif={style.capitales} changer={(capitales) => changer({ capitales })} />
    </Groupe>
  );
}

export default function Reglages({ style, changer }: Props) {
  return (
    <div className="space-y-8">
      <Couleurs style={style} changer={changer} />
      <Lettres style={style} changer={changer} />
      <Groupe titre="Décor">
        <Decor style={style} changer={changer} />
      </Groupe>
      <Groupe titre="Mise en page">
        <div className="grid gap-4 sm:grid-cols-2">
          {(Object.keys(FORMES_DE_THEME) as Axe[])
            .filter((axe) => axe !== "ornement" && axe !== "place")
            .map((axe) => (
              <Choix
                key={axe}
                nom={FORMES_DE_THEME[axe].nom}
                valeur={style[axe]}
                options={enOptions(FORMES_DE_THEME[axe].choix)}
                changer={(cle) => changer({ [axe]: cle })}
              />
            ))}
        </div>
      </Groupe>
      <Groupe titre="Mesures">
        {(Object.keys(MESURES) as Mesure[]).map((mesure) => (
          <Curseur key={mesure} {...MESURES[mesure]} valeur={style[mesure]} changer={(valeur) => changer({ [mesure]: valeur })} />
        ))}
        <Bascule nom="Réduire le texte pour tenir sur une page" actif={style.unePage} changer={(unePage) => changer({ unePage })} />
      </Groupe>
    </div>
  );
}
