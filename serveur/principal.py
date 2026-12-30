"""CV principal d'une personne : tous les CV de ses offres partent de lui."""

import json
import secrets
import time

from serveur.documents import adapter, composer
from serveur.notes import lire_note, poser_note

PRINCIPAL = "cv-base"
RANGES = "mes-cv"


def ranger_cv(stockage, cle, document, nom, marque=""):
    """Range un CV dans « Mes CV » ; la même marque remplace le précédent."""
    note = f"cv-libre-{marque or secrets.token_hex(4)}"
    autres = [range for range in lire_note(stockage, cle, RANGES) or [] if range["cle"] != note]
    poser_note(stockage, cle, note, document)
    poser_note(stockage, cle, RANGES, [*autres, {"cle": note, "nom": nom, "date": int(time.time() * 1000)}])
    return note


def confier(stockage, cle, note, document, nom):
    """Écrit la version d'un agent. Celle que la personne avait retouchée reste dans « Mes CV »."""
    actuelle = stockage.lire("personnes", cle, "notes", note, defaut={"json": "null"})
    if not actuelle.get("agent") and (retouche := json.loads(actuelle["json"])):
        ranger_cv(stockage, cle, retouche, nom, note.removeprefix("cv-")[:8])
    poser_note(stockage, cle, note, document, agent=True)


def installer(stockage, cle, document):
    """Nouveau CV principal, ou aucun quand il reste à composer ; l'ancien rejoint « Mes CV » s'il est différent."""
    ancien = lire_principal(stockage, cle, stockage.lire("personnes", cle, "contenu"))
    if ancien and ancien != document:
        ranger_cv(stockage, cle, ancien, "Ancien CV principal")
    if ancien:
        poser_note(stockage, cle, PRINCIPAL, None)
    if document:
        stockage.ecrire("personnes", cle, "importe", valeur=document)
    else:
        stockage.supprimer("personnes", cle, "importe")


def proposer(stockage, cle, contenu):
    """CV importé ou, à défaut, composé à partir des textes de la personne."""
    if importe := stockage.lire("personnes", cle, "importe"):
        return importe
    if not contenu or not contenu["cv"]:
        return None
    style = stockage.lire("personnes", cle, "apparence", defaut={}).get("style", {})
    return composer(contenu["cv"], contenu["recherche"]["contrats"]) | {"style": style}


def lire_principal(stockage, cle, contenu):
    """CV principal avec les retouches de la personne."""
    return lire_note(stockage, cle, PRINCIPAL) or proposer(stockage, cle, contenu)


def lire_cv_offre(stockage, cle, contenu, identifiant):
    """CV d'une offre : celui que la personne a retouché, sinon son CV de base adapté."""
    if retouche := lire_note(stockage, cle, f"cv-{identifiant}"):
        return retouche
    base = lire_note(stockage, cle, (lire_note(stockage, cle, "bases") or {}).get(identifiant, PRINCIPAL)) or lire_note(stockage, cle, PRINCIPAL)
    offre = next(offre for offre in contenu["offres"] if offre["id"] == identifiant)
    return adapter(base or proposer(stockage, cle, contenu), offre | contenu["analyses"][identifiant[:8]])
