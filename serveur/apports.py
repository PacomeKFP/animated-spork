"""Ce que la personne ajoute depuis son espace : notes pour l'IA et CV principal modifié."""

import json
import re

BALISE = re.compile(r"</?[abceikmnpsu](?: [^<>]*)?>|\u00ad")
CV_MAXIMUM = 9_000
APPORTS_MAXIMUM = 3_000


def lire_note(stockage, cle, nom):
    note = stockage.lire("personnes", cle, "notes", nom)
    return json.loads(note["json"]) if note else None


def lignes_du_cv(document):
    elements = [element for section in document.get("sections", []) for element in section["elements"]]
    return [BALISE.sub("", ligne) for element in elements for ligne in [element["titre"], *element["lignes"]] if ligne]


def enrichir(stockage, cle, texte):
    propos, principal = lire_note(stockage, cle, "apropos") or "", lire_note(stockage, cle, "cv-base") or {}
    ajouts = [propos, *(ligne for ligne in lignes_du_cv(principal) if ligne not in texte)]
    apports = "\n".join(ajout for ajout in ajouts if ajout.strip())[:APPORTS_MAXIMUM]
    return f"{texte[:CV_MAXIMUM]}\n\nPrécisions de la personne :\n{apports}" if apports else texte
