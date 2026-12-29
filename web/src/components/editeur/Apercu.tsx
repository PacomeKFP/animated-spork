import { Download, LoaderCircle, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { voirPages } from "@/lib/lecteurPdf";

type Props = { pdf: Blob | null; titre: string; fermer: () => void; telecharger: () => void };

function usePages(pdf: Blob | null) {
  const [pages, setPages] = useState<string[]>([]);
  useEffect(() => {
    let actif = true;
    if (pdf) voirPages(pdf).then((lues) => actif && setPages(lues));
    return () => {
      actif = false;
    };
  }, [pdf]);
  return pages;
}

function Pages({ pages }: { pages: string[] }) {
  if (!pages.length) return <LoaderCircle className="mx-auto my-32 size-7 animate-spin text-lilas-encre" aria-label="Aperçu en préparation" />;
  return pages.map((page, rang) => (
    <img key={page} src={page} alt={`Page ${rang + 1} sur ${pages.length}`} className="mx-auto w-full max-w-3xl rounded-sm bg-white shadow-haute" />
  ));
}

export default function Apercu({ pdf, titre, fermer, telecharger }: Props) {
  const pages = usePages(pdf);
  return (
    <Dialog.Root open onOpenChange={(ouvert) => !ouvert && fermer()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-in bg-encre/40 backdrop-blur-[3px] fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-2 z-50 mx-auto flex max-w-4xl animate-in flex-col overflow-hidden rounded-[1.75rem] bg-fond shadow-haute outline-none fade-in-0 zoom-in-98 sm:inset-5"
        >
          <header className="flex flex-none items-center gap-2 border-b bg-papier px-4 py-2.5">
            <Dialog.Title className="min-w-0 flex-1 truncate font-rond font-bold">{titre}</Dialog.Title>
            {pages.length > 1 && <span className="text-sm text-douce">{pages.length} pages</span>}
            <Button taille="moyen" disabled={!pages.length} onClick={telecharger}>
              <Download /> Télécharger
            </Button>
            <Dialog.Close asChild>
              <Button genre="nu" taille="rond" aria-label="Fermer l'aperçu">
                <X />
              </Button>
            </Dialog.Close>
          </header>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-7">
            <Pages pages={pages} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
