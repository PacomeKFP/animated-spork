import { enCours } from "@/lib/admin";
import { type Espace, estEnCours } from "@/lib/donnees";
import { accueillir } from "@/lib/memoire";
import { synchroniser } from "@/lib/nuage";
import { appeler, relire } from "@/lib/session";

type Pouls = Pick<Espace, "etat" | "textes" | "lectures">;

const RYTHME = 2500;

const empreinte = ({ etat, textes, lectures }: Pouls) => JSON.stringify([etat.date, textes, lectures]);
const occupe = ({ etat, textes, lectures }: Pouls) => enCours(etat) || lectures.length > 0 || Object.values(textes).some(estEnCours);

/** Ce qui a changé ailleurs pendant que la page était cachée apparaît au retour. */
function auRetour(agir: () => void) {
  const revenir = () => !document.hidden && agir();
  document.addEventListener("visibilitychange", revenir);
  return () => document.removeEventListener("visibilitychange", revenir);
}

/** Lit l'espace, puis le relit tant qu'un travail est en cours et à chaque signal. */
export function suivreEspace(montrer: (espace: Espace) => void, refuser: (raison: string) => void) {
  let connue = "";
  let rythme = 0;
  const echouer = ({ message }: Error) => (connue ? attendre() : refuser(message));
  const attendre = () => {
    clearTimeout(rythme);
    rythme = window.setTimeout(prendre, RYTHME);
  };
  const recevoir = (espace: Espace) => {
    if (connue) accueillir(espace.notes);
    else synchroniser(espace.cle, espace.notes);
    connue = empreinte(espace);
    montrer(espace);
    if (occupe(espace)) attendre();
  };
  const lire = () => appeler<Espace>("/api/moi").then(recevoir, echouer);
  const prendre = () => appeler<Pouls>("/api/moi/etat").then((pouls) => (empreinte(pouls) === connue ? attendre() : lire()), echouer);
  lire();
  const arrets = [relire(lire), auRetour(lire), () => clearTimeout(rythme)];
  return () => {
    for (const arreter of arrets) arreter();
  };
}
