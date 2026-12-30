"""Textes demandés offre par offre : un fichier par offre, donc plusieurs demandes à la fois sans conflit."""

import time

DELAI = 900


def lire_textes(stockage, cle):
    lus = {court: stockage.lire("personnes", cle, "textes", court) for court in stockage.lister("personnes", cle, "textes")}
    return {court: texte for court, texte in lus.items() if texte}


def montrer_taches(stockage, cle):
    return {court: {"etape": texte["etape"], "depuis": texte["depuis"]} for court, texte in lire_textes(stockage, cle).items()}


def fusionner(stockage, cle, contenu):
    for court, texte in lire_textes(stockage, cle).items():
        if court in contenu["analyses"] and texte.get("textes"):
            contenu["analyses"][court] |= texte["textes"]
    return contenu


def commencer(stockage, cle, court):
    actuel = stockage.lire("personnes", cle, "textes", court, defaut={})
    if actuel.get("etape") == "encours" and time.time() - actuel["depuis"] < DELAI:
        return False
    stockage.ecrire("personnes", cle, "textes", court, valeur=actuel | {"etape": "encours", "depuis": time.time()})
    return True


def terminer(stockage, cle, demandee, textes):
    """Range les textes écrits, celui de l'offre demandée et ceux préparés d'avance. Rien si l'espace a été supprimé entre-temps."""
    stockage.actualiser()
    demande = stockage.lire("personnes", cle, "textes", demandee)
    if not demande:
        return
    for court, texte in ({demandee: None} | textes).items():
        fin = {"etape": "fait", "textes": texte} if texte else {"etape": "echec"}
        stockage.ecrire("personnes", cle, "textes", court, valeur=demande | fin)
