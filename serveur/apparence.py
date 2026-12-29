"""Style relevé sur le CV importé : thème par défaut de la personne, précisé ensuite par le modèle d'IA."""

from serveur.consignes import THEME
from serveur.moteur import decrire_image


def deposer(stockage, cle, apparence):
    stockage.ecrire("personnes", cle, "apparence", valeur=apparence)


def lire_style(stockage, cle):
    return stockage.lire("personnes", cle, "apparence", defaut={}).get("style")


def affiner(stockage, cle, generer):
    stockage.actualiser()
    apparence = stockage.lire("personnes", cle, "apparence")
    precisions = decrire_image(generer, THEME, apparence["apercu"], apparence["choix"])
    stockage.actualiser()
    if stockage.lire("personnes", cle, "fiche"):
        deposer(stockage, cle, {"style": apparence["style"] | precisions})
