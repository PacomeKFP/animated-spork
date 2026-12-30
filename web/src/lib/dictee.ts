import { useEffect, useRef, useState } from "react";
import { ecouter } from "@/lib/ecoute";
import { appeler } from "@/lib/session";

const REFUS = "Autorise le micro dans ton navigateur pour dicter.";
const PERTE = "Un passage n'a pas pu être écrit, répète-le.";

function transcrire(son: Blob) {
  const formulaire = new FormData();
  formulaire.set("son", son, "passage");
  return appeler<string>("/api/dictee", "POST", formulaire);
}

/** Le modèle met une dizaine de secondes à se lancer : autant commencer pendant que la personne parle. */
const reveiller = () => transcrire(new Blob()).catch(() => "");

/** Passages transcrits par le serveur, rendus dans l'ordre où ils ont été dits. */
function usePassages(ajouter: (texte: string) => void, dire: (message: string) => void) {
  const [attente, compter] = useState(0);
  const file = useRef(Promise.resolve());
  const poser = useRef(ajouter);
  useEffect(() => {
    poser.current = ajouter;
  });
  const recevoir = (son: Blob) => {
    compter((nombre) => nombre + 1);
    file.current = Promise.all([transcrire(son), file.current])
      .then(([texte]) => {
        if (texte) poser.current(texte);
      })
      .catch(() => dire(PERTE))
      .finally(() => compter((nombre) => nombre - 1));
  };
  return { attente, recevoir };
}

/** Dictée : le texte arrive par passages, pendant que la personne parle. */
export function useDictee(ajouter: (texte: string) => void) {
  const [actif, activer] = useState(false);
  const [volume, montrer] = useState(0);
  const [message, dire] = useState("");
  const { attente, recevoir } = usePassages(ajouter, dire);
  const arret = useRef<() => void>(undefined);
  useEffect(() => () => arret.current?.(), []);
  const commencer = async () => {
    dire("");
    reveiller();
    try {
      arret.current = await ecouter(recevoir, montrer);
      activer(true);
    } catch {
      dire(REFUS);
    }
  };
  const finir = () => {
    arret.current?.();
    arret.current = undefined;
    activer(false);
  };
  return { actif, volume, attente, message, basculer: actif ? finir : commencer };
}
