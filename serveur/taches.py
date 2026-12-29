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


def terminer(stockage, cle, court, textes=None):
    stockage.actualiser()
    actuel = stockage.lire("personnes", cle, "textes", court)
    if actuel:
        stockage.ecrire("personnes", cle, "textes", court, valeur=actuel | ({"etape": "fait", "textes": textes} if textes else {"etape": "echec"}))
