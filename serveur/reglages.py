"""Réglages de l'administrateur : modèle d'IA et thèmes partagés, sans jamais renvoyer un secret."""

from serveur.coffre import chiffrer, dechiffrer

IA_DEFAUT = {"moteur": "interne", "adresse": "https://openrouter.ai/api/v1", "modele": "", "cle": "", "maximum": 80}


def lire_ia(stockage):
    return IA_DEFAUT | stockage.lire("ia", defaut={})


def montrer_ia(stockage):
    ia = lire_ia(stockage)
    return ia | {"cle": "", "cle_presente": bool(ia["cle"])}


def enregistrer_ia(stockage, demande):
    ancienne = lire_ia(stockage)
    meme_adresse = demande.adresse == ancienne["adresse"]
    cle = chiffrer(demande.cle) or (ancienne["cle"] if meme_adresse else "")
    stockage.ecrire("ia", valeur=demande.model_dump() | {"cle": cle})


def ouvrir_ia(stockage):
    ia = lire_ia(stockage)
    return ia | {"cle": dechiffrer(ia["cle"])}
