"""Création des espaces personnels et recherche d'une personne par son lien."""

import secrets
import time

from serveur import cles, contacts, questions, recits
from serveur.coffre import nouveau_jeton
from serveur.notes import lister_notes
from serveur.principal import installer, proposer
from serveur.taches import fusionner, montrer_taches

ACCUEIL = "accueil"
JOUR = 86_400
DEPARTS_PAR_JOUR = 6


def attendre(stockage, cle, etape="lecture", detail="Démarrage"):
    etat = {"etape": etape, "detail": detail, "fait": 0, "total": 0, "date": int(time.time() * 1000), "depuis": time.time()}
    stockage.ecrire("personnes", cle, "etat", valeur=etat)


def deposer(stockage, cle, cv):
    """Range le texte du CV, le fichier d'origine et, pour un PDF, le document qui le reproduit."""
    stockage.ecrire("personnes", cle, "source", valeur={"fichier": cv["nom"], "texte": cv["texte"]})
    stockage.ecrire("personnes", cle, "fichier", valeur={"nom": cv["nom"], "octets": cv["octets"]})
    installer(stockage, cle, cv["document"])


def creer(stockage, nom, objectif, accord, cv=None, recit=""):
    """Un espace part d'un CV, d'un récit ou des deux ; sans rien, la personne commence elle-même depuis son lien."""
    cle = secrets.token_hex(6)
    if cv:
        deposer(stockage, cle, cv)
    if recit:
        recits.ajouter(stockage, cle, recit)
    attendre(stockage, cle, *(() if cv or recit else (ACCUEIL, "En attente de la personne")))
    fiche = {"nom": nom, "objectif": objectif, "accord": accord, "jeton": nouveau_jeton(), "cree": time.time()}
    stockage.ecrire("personnes", cle, "fiche", valeur=fiche)
    return cle


def remplacer_cv(stockage, cle, cv):
    """Nouveau CV : le parcours est relu et l'ancien CV principal laisse la place."""
    deposer(stockage, cle, cv)
    if contenu := stockage.lire("personnes", cle, "contenu"):
        stockage.ecrire("personnes", cle, "contenu", valeur=contenu | {"cv": None})


def viser(stockage, cle, objectif):
    """Nouvelle recherche : métiers, mots et offres repartiront de cet objectif."""
    fiche = stockage.lire("personnes", cle, "fiche")
    departs = [instant for instant in fiche.get("departs", []) if instant > time.time() - JOUR]
    if len(departs) >= DEPARTS_PAR_JOUR:
        return False
    if not stockage.lire("personnes", cle, "source") and not recits.lister(stockage, cle):
        recits.ajouter(stockage, cle, objectif)
    nouveautes = {"objectif": objectif or fiche["objectif"], "reorienter": True, "departs": [*departs, time.time()]}
    stockage.ecrire("personnes", cle, "fiche", valeur=fiche | nouveautes)
    return True


def confirmer(stockage, cle):
    """La nouvelle recherche a abouti."""
    fiche = stockage.lire("personnes", cle, "fiche")
    if fiche.pop("reorienter", None):
        stockage.ecrire("personnes", cle, "fiche", valeur=fiche)


def resumer(stockage, cle):
    fiche = stockage.lire("personnes", cle, "fiche")
    contenu = stockage.lire("personnes", cle, "contenu", defaut={})
    suivi = stockage.lire("personnes", cle, "notes", "suivi", defaut={"json": "{}"})
    return fiche | {
        "cle": cle,
        "nom": contenu.get("nom") or fiche["nom"],
        "quete": contenu.get("quete") or fiche["objectif"],
        "offres": len(contenu.get("offres", [])),
        "postulees": suivi["json"].count('"postule"'),
        "etat": stockage.lire("personnes", cle, "etat"),
    }


def lister(stockage):
    cles = [cle for cle in stockage.lister("personnes") if stockage.lire("personnes", cle, "fiche")]
    return sorted((resumer(stockage, cle) for cle in cles), key=lambda personne: personne["cree"])


def trouver(stockage, jeton):
    for cle in stockage.lister("personnes"):
        fiche = stockage.lire("personnes", cle, "fiche")
        if fiche and secrets.compare_digest(fiche["jeton"].encode(), jeton.encode()):
            return cle
    return None


def renouveler(stockage, cle):
    fiche = stockage.lire("personnes", cle, "fiche")
    stockage.ecrire("personnes", cle, "fiche", valeur=fiche | {"jeton": nouveau_jeton()})


def pouls(stockage, cle):
    lectures = [recit["id"] for recit in recits.lister(stockage, cle) if recit["etape"] == "lecture"]
    return {"etat": stockage.lire("personnes", cle, "etat"), "textes": montrer_taches(stockage, cle), "lectures": lectures}


def espace(stockage, cle):
    contenu = stockage.lire("personnes", cle, "contenu")
    if contenu:
        fusionner(stockage, cle, contenu)
    return pouls(stockage, cle) | {
        "cle": cle,
        "contenu": contenu,
        "contacts": contacts.montrer(stockage, cle, contenu) if contenu else {},
        "notes": lister_notes(stockage, cle),
        "themes": stockage.lire("themes", defaut=[]),
        "principal": proposer(stockage, cle, contenu),
        "recits": recits.lister(stockage, cle),
        "agent": cles.montrer(stockage, cle),
        "questions": questions.lister(stockage, cle),
        "candidatures": {court: stockage.lire("personnes", cle, "candidatures", court)["pages"] for court in stockage.lister("personnes", cle, "candidatures")},
        "objectif": stockage.lire("personnes", cle, "fiche")["objectif"],
    }
