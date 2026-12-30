"""Relances de la recherche : par la personne, par l'administrateur ou automatiquement après le relevé de nuit."""

import time

from serveur.personnes import ACCUEIL, attendre

JOUR = 86_400
JOURS = {"jamais": 0, "quotidien": 1, "triple": 3, "hebdomadaire": 7}
REPOS = 6 * 3600
MARGE = 6 * 3600


def lire_rythme(stockage):
    return stockage.lire("rythme", defaut={"rythme": "jamais"})["rythme"]


def libre(stockage, cle):
    etat = stockage.lire("personnes", cle, "etat")
    return bool(etat) and etat["etape"] in ("pret", "erreur")


def disponible(stockage, cle):
    """Libre, ou pas encore commencé."""
    return stockage.lire("personnes", cle, "etat")["etape"] in ("pret", "erreur", ACCUEIL)


def derniere(stockage, cle):
    return stockage.lire("personnes", cle, "etat").get("depuis", 0)


def reprise(stockage, cle):
    """Heure à partir de laquelle la personne peut relancer elle-même une recherche."""
    return derniere(stockage, cle) + REPOS


def relancer(stockage, lancer, cles):
    libres = [cle for cle in cles if libre(stockage, cle)]
    for cle in libres:
        attendre(stockage, cle)
        lancer(cle)
    return len(libres)


def relancer_echues(stockage, lancer):
    jours = JOURS[lire_rythme(stockage)]
    limite = time.time() - jours * JOUR + MARGE
    echues = [cle for cle in stockage.lister("personnes") if libre(stockage, cle) and derniere(stockage, cle) < limite]
    return relancer(stockage, lancer, echues) if jours else 0
