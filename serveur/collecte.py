"""Collecte lente : chaque site est lu page par page, puis tenu à jour chaque nuit."""

import time

import httpx

from serveur.fiches import completer, presenter
from serveur.fonds import Fonds
from serveur.tri import nature

INTERVALLE = 1
ETAPE = 300
REFUS_MAXIMUM = 5
REFUS = {401, 403, 429, 503}
DISPARUE = {404, 410}
ORDRE = {"stage": 0, "alternance": 1, "emploi": 2}


def lire_une(fonds, ligne):
    """Vrai si le site a répondu, faux s'il refuse : plusieurs refus de suite arrêtent la collecte."""
    try:
        fonds.ranger(ligne["url"], completer(presenter(ligne)))
    except httpx.HTTPStatusError as erreur:
        if erreur.response.status_code in DISPARUE:
            fonds.ranger(ligne["url"])
        return erreur.response.status_code not in REFUS
    except (httpx.HTTPError, ValueError, KeyError, AttributeError):
        return True
    return True


def collecter(stockage, cle, lignes, contrats, duree):
    fonds = Fonds(stockage, cle)
    publiees = {ligne["url"]: ligne for ligne in lignes}
    connues = fonds.connues()
    fonds.retirer(connues - publiees.keys())
    recentes = sorted((ligne for url, ligne in publiees.items() if url not in connues), key=lambda ligne: ligne["date"], reverse=True)
    attente = sorted((ligne for ligne in recentes if cle == "stagefr" or nature(ligne["titre"]) in contrats), key=lambda ligne: ORDRE[nature(ligne["titre"])])
    fin, refus, rang = time.monotonic() + duree, 0, 0
    for rang, ligne in enumerate(attente, 1):
        depart = time.monotonic()
        refus = 0 if lire_une(fonds, ligne) else refus + 1
        if refus == REFUS_MAXIMUM or depart > fin:
            break
        if rang % ETAPE == 0:
            fonds.deposer(len(attente) - rang)
        time.sleep(max(0, INTERVALLE - (time.monotonic() - depart)))
    fonds.deposer(len(attente) - rang)
