"""Avancement visible d'une préparation et arrêt propre en cas d'échec."""

import time

from serveur.moteur import EchecIa


class Retiree(Exception):
    pass


def suivre(stockage, cle, etape, detail="", fait=0, total=0):
    stockage.actualiser()
    if not stockage.lire("personnes", cle, "fiche"):
        raise Retiree
    ancien = stockage.lire("personnes", cle, "etat", defaut={})
    suivi = {"etape": etape, "detail": detail, "fait": fait, "total": total, "date": int(time.time() * 1000), "depuis": ancien.get("depuis", time.time())}
    stockage.ecrire("personnes", cle, "etat", valeur=suivi)


def securiser(stockage, cle, action):
    stockage.actualiser()
    try:
        action()
    except Retiree:
        return
    except EchecIa as erreur:
        suivre(stockage, cle, "erreur", f"IA : {erreur}")
    except Exception as erreur:
        suivre(stockage, cle, "erreur", f"Préparation interrompue ({type(erreur).__name__})")
        raise
