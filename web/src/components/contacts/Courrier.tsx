import { ArrowUpRight, Mail } from "lucide-react";
import { useState } from "react";
import Copier from "@/components/Copier";
import { Button } from "@/components/ui/button";
import { Champ, Texte } from "@/components/ui/champs";
import Onglets from "@/components/ui/onglets";
import { PRINCIPAL, useCvGarde } from "@/lib/classeur";
import { aborder, adresser, rediger } from "@/lib/courrier";
import type { CvDocument } from "@/lib/cv";
import type { Contact, Offre } from "@/lib/donnees";

const VOIES = { linkedin: "Message LinkedIn", courriel: "E-mail" };
const LIMITE = 300;

type Props = { offre: Offre; principal: CvDocument; contact?: Contact };

function SurLinkedin({ offre, contact }: Props) {
  const [texte, ecrire] = useState(() => aborder(offre, contact));
  return (
    <>
      <Texte grand nom="Message" valeur={texte} changer={ecrire} aide={`${texte.length} caractères sur ${LIMITE} pour une demande de contact`} />
      <div className="flex flex-wrap gap-2">
        <Copier texte={texte} nom="Copier" />
        {contact?.lien && (
          <Button asChild genre="doux" taille="moyen">
            <a href={contact.lien} target="_blank" rel="noreferrer">
              Ouvrir son profil <ArrowUpRight />
            </a>
          </Button>
        )}
      </div>
    </>
  );
}

function ParCourriel({ offre, principal, contact }: Props) {
  const cv = useCvGarde(PRINCIPAL) ?? principal;
  const [adresse, viser] = useState(contact?.courriel ?? "");
  const [{ objet, corps }, noter] = useState(() => rediger(offre, cv, contact));
  const aide = contact?.suppose ? "Adresse supposée, d'après celles de l'annonce : à vérifier" : undefined;
  return (
    <>
      <Champ nom="Adresse" valeur={adresse} changer={viser} aide={aide} invite="prenom.nom@entreprise.fr" />
      <Champ nom="Objet" valeur={objet} changer={(objet) => noter({ objet, corps })} />
      <Texte
        grand
        nom="Message"
        valeur={corps}
        changer={(corps) => noter({ objet, corps })}
        aide="Joins le PDF de ton CV, à télécharger depuis l'onglet CV adapté."
      />
      <div className="flex flex-wrap gap-2">
        <Button asChild taille="moyen">
          <a href={adresser(adresse, { objet, corps })}>
            <Mail /> Ouvrir dans ma messagerie
          </a>
        </Button>
        <Copier texte={corps} nom="Copier" />
      </div>
    </>
  );
}

/** Message prêt à relire : rien ne part sans la personne. */
export default function Courrier(props: Props) {
  const [voie, choisir] = useState(props.contact?.courriel ? "courriel" : "linkedin");
  return (
    <section className="space-y-4 rounded-3xl bg-voile/60 p-4">
      <h3 className="px-1 font-rond font-bold">{props.contact ? `Écrire à ${props.contact.nom}` : "Message d'approche"}</h3>
      <Onglets nom="Moyen d'écrire" valeur={voie} options={VOIES} choisir={choisir} />
      {voie === "linkedin" ? <SurLinkedin {...props} /> : <ParCourriel {...props} />}
    </section>
  );
}
