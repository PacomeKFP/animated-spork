"""Ce que la personne ajoute depuis son espace : récits rangés et CV principal modifié."""

from serveur.documents import lister_textes
from serveur.notes import lire_note
from serveur.recits import lister, rassembler

CV_MAXIMUM = 9_000
APPORTS_MAXIMUM = 4_000


def lister_ajouts(stockage, cle, texte):
    """Lignes que la personne a écrites dans son CV principal et que le fichier d'origine ne contient pas."""
    principal = lire_note(stockage, cle, "cv-base") or {}
    return [ligne for section in principal.get("sections", []) for ligne in lister_textes(section) if ligne not in texte]


def enrichir(stockage, cle, texte):
    """Texte donné au modèle : le CV et les informations de la personne, ou ses récits quand elle n'a pas de CV."""
    if not texte:
        texte = "\n\n".join(recit["texte"] for recit in lister(stockage, cle))
    apports = "\n".join([*rassembler(stockage, cle), *lister_ajouts(stockage, cle, texte)])[:APPORTS_MAXIMUM]
    return f"{texte[:CV_MAXIMUM]}\n\nPrécisions de la personne :\n{apports}" if apports else texte
