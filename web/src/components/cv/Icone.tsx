import { dessinDe, HAUTEUR_ICONE, type NomIcone } from "@/lib/icones";

export default function Icone({ nom }: { nom: NomIcone }) {
  const { largeur, trace } = dessinDe(nom);
  return (
    <svg className="icone" viewBox={`0 0 ${largeur} ${HAUTEUR_ICONE}`} style={{ aspectRatio: `${largeur} / ${HAUTEUR_ICONE}` }} aria-hidden="true">
      <path d={trace} />
    </svg>
  );
}
