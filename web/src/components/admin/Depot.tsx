import { Upload } from "lucide-react";

export default function Depot({ fichiers, choisir }: { fichiers: File[]; choisir: (fichiers: File[]) => void }) {
  return (
    <label
      onDragOver={(evenement) => evenement.preventDefault()}
      onDrop={(evenement) => {
        evenement.preventDefault();
        choisir([...evenement.dataTransfer.files]);
      }}
      className="flex min-h-28 cursor-pointer items-center gap-5 rounded-3xl border border-dashed border-lilas bg-papier/80 px-6 py-5 transition hover:bg-papier hover:shadow-douce"
    >
      <span className="grid size-13 flex-none place-items-center rounded-full bg-lilas-pale text-lilas-encre">
        <Upload className="size-5" />
      </span>
      <span>
        <span className="block font-medium">{fichiers.map(({ name }) => name).join(", ") || "Déposer un ou plusieurs CV"}</span>
        <span className="block text-sm text-douce">Un espace par fichier PDF, DOCX ou TXT. Un PDF garde sa mise en page exacte.</span>
      </span>
      <input type="file" multiple accept=".pdf,.docx,.txt" className="sr-only" onChange={({ target }) => choisir([...(target.files ?? [])])} />
    </label>
  );
}
