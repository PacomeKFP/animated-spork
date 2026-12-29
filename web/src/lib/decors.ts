type Forme = "rond" | "carre" | "doux" | "creux";
/** Position et taille en pourcentage d'un carré collé au coin haut droit, forme, puis force de la couleur. */
export type Trace = [x: number, y: number, l: number, h: number, forme?: Forme, force?: number];
type Decor = { nom: string; opacite: number; traces?: Trace[] };

const grille = (colonnes: number, lignes: number, tracer: (colonne: number, ligne: number) => Trace | null) =>
  Array.from({ length: colonnes * lignes }, (_, rang) => tracer(rang % colonnes, Math.floor(rang / colonnes))).filter((trace) => trace !== null);

export const DECORS: Record<string, Decor> = {
  aucun: { nom: "Aucun", opacite: 1 },
  cercle: { nom: "Cercle", opacite: 0.18, traces: [[32, -41, 100, 100]] },
  arc: { nom: "Quart de cercle", opacite: 0.2, traces: [[41, -59, 118, 118]] },
  bulles: {
    nom: "Bulles",
    opacite: 0.3,
    traces: [
      [62, -14, 50, 50],
      [42, 12, 20, 20, "rond", 0.7],
      [74, 42, 14, 14],
      [58, 42, 7, 7, "rond", 0.6],
    ],
  },
  collines: {
    nom: "Collines",
    opacite: 0.22,
    traces: [
      [14, -72, 92, 92, "rond", 0.6],
      [48, -58, 92, 92, "rond", 0.8],
      [78, -34, 92, 92],
    ],
  },
  anneaux: {
    nom: "Anneaux",
    opacite: 0.35,
    traces: [
      [38, -52, 114, 114],
      [44, -46, 102, 102, "creux"],
      [58, -32, 74, 74, "rond", 0.7],
      [64, -26, 62, 62, "creux"],
      [78, -12, 34, 34, "rond", 0.5],
    ],
  },
  points: { nom: "Points", opacite: 0.45, traces: grille(7, 5, (colonne, ligne) => [38 + colonne * 8.5, 7 + ligne * 8.5, 3, 3]) },
  mosaique: {
    nom: "Mosaïque",
    opacite: 0.5,
    traces: grille(4, 4, (colonne, ligne) =>
      colonne >= ligne ? [36 + colonne * 16, ligne * 16, 14.5, 14.5, "carre", 1 - (3 - colonne + ligne) * 0.22] : null,
    ),
  },
  damier: {
    nom: "Damier",
    opacite: 0.35,
    traces: grille(6, 4, (colonne, ligne) => ((colonne + ligne) % 2 ? [46 + colonne * 9, ligne * 9, 9, 9, "carre"] : null)),
  },
  galets: {
    nom: "Galets",
    opacite: 0.28,
    traces: [
      [56, -10, 34, 34, "doux"],
      [80, 16, 30, 30, "doux", 0.65],
      [46, 18, 16, 16, "doux", 0.5],
    ],
  },
  bandes: {
    nom: "Bandes",
    opacite: 0.6,
    traces: [
      [34, 0, 66, 4.5, "carre"],
      [52, 8, 48, 4.5, "carre", 0.65],
      [70, 16, 30, 4.5, "carre", 0.4],
    ],
  },
  equerre: {
    nom: "Équerre",
    opacite: 0.9,
    traces: [
      [44, 7, 49, 1.6, "carre"],
      [91.4, 7, 1.6, 49, "carre"],
    ],
  },
  confettis: {
    nom: "Confettis",
    opacite: 0.5,
    traces: [
      [88, 6, 6, 6],
      [70, 12, 4, 4, "carre", 0.8],
      [80, 24, 8, 8, "rond", 0.5],
      [54, 5, 5, 5, "rond", 0.7],
      [60, 24, 3, 3],
      [93, 34, 4, 4, "carre", 0.6],
      [42, 14, 3.5, 3.5, "carre", 0.5],
      [74, 38, 3.5, 3.5, "rond", 0.8],
      [90, 50, 3, 3, "rond", 0.6],
    ],
  },
  lisere: { nom: "Liseré", opacite: 1 },
  cadre: { nom: "Cadre", opacite: 1 },
};

const ARRONDIS: Record<Forme, string> = { rond: "50%", creux: "50%", doux: "28%", carre: "0" };

export function placer([x, y, l, h, forme = "rond", force = 1]: Trace, place: string) {
  const gauche = place.endsWith("gauche") ? 100 - x - l : x;
  const haut = place.startsWith("bas") ? 100 - y - h : y;
  return { forme, force, cadre: { left: `${gauche}%`, top: `${haut}%`, width: `${l}%`, height: `${h}%`, borderRadius: ARRONDIS[forme] } };
}

const OPPOSES: Record<string, string> = { "haut-droite": "bas-gauche", "bas-gauche": "haut-droite", "haut-gauche": "bas-droite", "bas-droite": "haut-gauche" };
export const opposer = (place: string) => OPPOSES[place];
