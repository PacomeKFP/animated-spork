import { useEffect, useState } from "react";
import Impression from "@/components/editeur/Impression";
import type { CvDocument } from "@/lib/cv";
import type { Style } from "@/lib/styles";
import { telecharger } from "@/lib/telecharger";
import { completer } from "@/lib/themes";

type Recu = Omit<CvDocument, "style"> & { style: Partial<Style> };

const finir = (pdf: Blob | null) => pdf && telecharger(pdf, "cv.pdf");

/** Page ouverte par le navigateur du serveur : il y dépose un CV et reçoit son PDF. */
export default function Tirage() {
  const [cv, recevoir] = useState<CvDocument>();
  useEffect(() => {
    Object.assign(window, { tirer: (recu: Recu) => recevoir({ ...recu, style: completer(recu.style) }) });
  }, []);
  return cv && <Impression cv={cv} format="pdf" finir={finir} />;
}
