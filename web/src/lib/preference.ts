import { useState } from "react";

const PREFIXE = "candidatures-affichage:";

function relire<T>(cle: string, defaut: T): T {
  try {
    return JSON.parse(localStorage.getItem(PREFIXE + cle) ?? "null") ?? defaut;
  } catch {
    return defaut;
  }
}

export function usePreference<T>(cle: string, defaut: T): [T, (valeur: T) => void] {
  const [valeur, setValeur] = useState(() => relire(cle, defaut));
  const changer = (nouvelle: T) => {
    setValeur(nouvelle);
    try {
      localStorage.setItem(PREFIXE + cle, JSON.stringify(nouvelle));
    } catch {
      // Sans stockage, la préférence vaut pour la visite en cours.
    }
  };
  return [valeur, changer];
}
