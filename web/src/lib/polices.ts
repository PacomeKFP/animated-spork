export const POLICES = {
  figtree: "Figtree",
  inter: "Inter",
  "source-sans-3": "Source Sans",
  "work-sans": "Work Sans",
  "dm-sans": "DM Sans",
  "ibm-plex-sans": "IBM Plex Sans",
  montserrat: "Montserrat",
  poppins: "Poppins",
  raleway: "Raleway",
  nunito: "Nunito",
  jost: "Jost",
  "source-serif-4": "Source Serif",
  "eb-garamond": "EB Garamond",
  lora: "Lora",
  "playfair-display": "Playfair Display",
  "cormorant-garamond": "Cormorant",
  "libre-baskerville": "Baskerville",
  "crimson-pro": "Crimson",
  carlito: "Carlito (Calibri)",
  arimo: "Arimo (Arial)",
  tinos: "Tinos (Times)",
  caladea: "Caladea (Cambria)",
  gelasio: "Gelasio (Georgia)",
  roboto: "Roboto",
  "open-sans": "Open Sans",
  lato: "Lato",
  "latin-modern": "Latin Modern (LaTeX)",
};

export type Police = keyof typeof POLICES;
export type Graisse = "400" | "600" | "700" | "italique";

const FICHIERS = import.meta.glob<string>("../polices/*.ttf", { eager: true, query: "?url", import: "default" });
const GRAISSES: Record<Graisse, FontFaceDescriptors> = {
  "400": { weight: "400" },
  "600": { weight: "600" },
  "700": { weight: "700" },
  italique: { weight: "400", style: "italic" },
};

export const adresse = (police: Police, graisse: Graisse) => FICHIERS[`../polices/${police}-${graisse}.ttf`];
export const famille = (police: Police) => `"CV ${police}"`;

for (const police of Object.keys(POLICES) as Police[])
  for (const [graisse, reglage] of Object.entries(GRAISSES) as [Graisse, FontFaceDescriptors][])
    document.fonts.add(new FontFace(`CV ${police}`, `url("${adresse(police, graisse)}")`, reglage));
