"""Création des espaces personnels et recherche d'une personne par son lien."""

import secrets
import time

from serveur.apparence import lire_style
from serveur.coffre import nouveau_jeton
from serveur.taches import fusionner, montrer_taches
from serveur.textes import lire_cv


def attendre(stockage, cle, etape="lecture", detail="Démarrage"):
    etat = {"etape": etape, "detail": detail, "fait": 0, "total": 0, "date": int(time.time() * 1000), "depuis": time.time()}
    stockage.ecrire("personnes", cle, "etat", valeur=etat)


def creer(stockage, nom_fichier, octets, objectif, accord):
    texte = lire_cv(nom_fichier, octets)
    cle = secrets.token_hex(6)
    stockage.ecrire("personnes", cle, "source", valeur={"fichier": nom_fichier, "texte": texte})
    attendre(stockage, cle)
    fiche = {"nom": nom_fichier.rsplit(".", 1)[0], "objectif": objectif, "accord": accord, "jeton": nouveau_jeton(), "cree": time.time()}
    stockage.ecrire("personnes", cle, "fiche", valeur=fiche)
    return cle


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
    return {"etat": stockage.lire("personnes", cle, "etat"), "textes": montrer_taches(stockage, cle)}


def espace(stockage, cle):
    notes = {nom: stockage.lire("personnes", cle, "notes", nom) for nom in stockage.lister("personnes", cle, "notes")}
    contenu = stockage.lire("personnes", cle, "contenu")
    if contenu:
        fusionner(stockage, cle, contenu)
    return pouls(stockage, cle) | {
        "cle": cle,
        "contenu": contenu,
        "notes": notes,
        "themes": stockage.lire("themes", defaut=[]),
        "style": lire_style(stockage, cle),
    }


def contrats_vises(stockage):
    contenus = (stockage.lire("personnes", cle, "contenu", defaut={}) for cle in stockage.lister("personnes"))
    return {"stage", "alternance"}.union(*(contenu.get("recherche", {}).get("contrats", []) for contenu in contenus))
