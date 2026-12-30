import type { Section } from "@/lib/cv";

export type Groupe = { cle: string; bande?: Section; corps: Section[]; cote: Section[] };

/** Une rubrique en pleine largeur coupe les colonnes, qui reprennent dessous. */
export function grouper(sections: Section[]): Groupe[] {
  const groupes: Groupe[] = [];
  for (const section of sections.filter(({ visible, place }) => visible && place !== "libre")) {
    if (section.place === "large") {
      groupes.push({ cle: section.id, bande: section, corps: [], cote: [] });
      continue;
    }
    if (!groupes.at(-1) || groupes.at(-1)?.bande) groupes.push({ cle: `groupe-${groupes.length}`, corps: [], cote: [] });
    groupes.at(-1)?.[section.place === "cote" ? "cote" : "corps"].push(section);
  }
  return groupes.some(({ bande }) => !bande) ? groupes : [...groupes, { cle: "groupe", corps: [], cote: [] }];
}

const ENTIERE = 6;
export const LARGEURS = { "6": "Toute la largeur", "4": "Deux tiers", "3": "Moitié", "2": "Un tiers" };

/** Passe une rubrique en pleine largeur : la colonne du même groupe reste au-dessus d'elle. */
export function elargir(sections: Section[], id: string) {
  const rang = sections.findIndex((section) => section.id === id);
  const debut = sections.findLastIndex(({ place }, position) => place === "large" && position < rang) + 1;
  const suivante = sections.findIndex(({ place }, position) => place === "large" && position > rang);
  const fin = suivante < 0 ? sections.length : suivante;
  const voisines = sections.slice(debut, fin).map((section, position) => ({ section, avant: debut + position < rang || section.place !== "corps" }));
  const garder = (avant: boolean) => voisines.filter((voisine) => voisine.section.id !== id && voisine.avant === avant).map(({ section }) => section);
  const elue = { ...sections[rang], place: "large" as const, largeur: undefined };
  sections.splice(debut, fin - debut, ...garder(true), elue, ...garder(false));
}

/** Rubriques regroupées par rangée, selon leur largeur. */
export function rangees(sections: Section[]) {
  const lignes: Section[][] = [];
  let reste = 0;
  for (const section of sections) {
    const largeur = section.largeur ?? ENTIERE;
    if (largeur > reste) lignes.push([]);
    reste = (largeur > reste ? ENTIERE : reste) - largeur;
    lignes.at(-1)?.push(section);
  }
  return lignes;
}

/** Rend toute la largeur à la rubrique qui se retrouve seule sur sa rangée. */
export function liberer(sections: Section[], { id, place }: Section) {
  const rangee = rangees(sections.filter((section) => section.place === place && section.visible)).find((ligne) => ligne.some((section) => section.id === id));
  if (rangee?.length === 2) for (const section of rangee) section.largeur = undefined;
}

export const partager = (voisine: Section, section: Section) => {
  const moitie = (voisine.largeur ?? ENTIERE) / 2;
  if (moitie < 2) return;
  voisine.largeur = moitie;
  section.largeur = moitie;
};
