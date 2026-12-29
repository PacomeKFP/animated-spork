const estObjet = (valeur: unknown): valeur is Record<string, unknown> => typeof valeur === "object" && valeur !== null;

/** Reprend les morceaux inchangés de l'ancienne valeur, pour ne redessiner que ce qui a bougé. */
export function conserver<T>(ancienne: T, nouvelle: T): T {
  if (!estObjet(ancienne) || !estObjet(nouvelle)) return nouvelle;
  const cles = Object.keys(nouvelle);
  const melange = (Array.isArray(nouvelle) ? [] : {}) as Record<string, unknown>;
  for (const cle of cles) melange[cle] = conserver(ancienne[cle], nouvelle[cle]);
  const identique = cles.length === Object.keys(ancienne).length && cles.every((cle) => melange[cle] === ancienne[cle]);
  return (identique ? ancienne : melange) as T;
}
