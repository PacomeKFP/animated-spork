import { type CvDocument, creerSection } from "@/lib/cv";
import { BASE } from "@/lib/styles";

const EXPERIENCES = [
  {
    titre: "Chargée d'études",
    lieu: "Coopérative Exemple, Lyon",
    dates: "2025 - 2026",
    lignes: ["Suivi de 12 projets avec les équipes locales et leurs partenaires.", "Synthèse mensuelle des résultats pour la direction."],
  },
  { titre: "Assistante de projet", lieu: "Atelier Exemple, Nantes", dates: "2024", lignes: ["Organisation de 6 ateliers et rédaction des comptes rendus."] },
];

export const EXEMPLE: CvDocument = {
  entete: {
    titre: "Chargée de projet",
    nom: "Camille Exemple",
    disponibilite: "Disponible dès septembre",
    coordonnees: ["Lyon, Rhône (69)", "06 00 00 00 00", "camille@exemple.fr"],
    photo: "",
  },
  sections: [
    creerSection("profil", "Profil", "texte", "corps", [
      { lignes: ["Formée à la gestion de projet, je cherche un poste où relier le terrain et l'analyse, avec des échanges réguliers entre équipes."] },
    ]),
    creerSection("experiences", "Expériences professionnelles", "parcours", "corps", EXPERIENCES),
    creerSection("formation", "Formation", "parcours", "corps", [{ titre: "Master Gestion de projet", lieu: "Université Exemple", dates: "2024" }]),
    creerSection("competences", "Compétences", "notions", "cote", [
      { titre: "Coordination", lignes: ["Planning, budget, comptes rendus"] },
      { titre: "Analyse", lignes: ["Excel, enquêtes, tableaux de bord"] },
      { titre: "Animation", lignes: ["Ateliers, formations courtes"] },
    ]),
    creerSection("langues", "Langues", "texte", "cote", [{ lignes: ["Français", "Anglais B2"] }]),
  ],
  style: BASE,
};
