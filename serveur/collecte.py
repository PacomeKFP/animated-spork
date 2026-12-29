"""Collecte lente : chaque site est lu page par page, en commençant par les annonces les plus proches des personnes inscrites."""

import time

import httpx

from serveur.fiches import completer, presenter
from serveur.fonds import Fonds

INTERVALLE = 1
ETAPE = 600
REFUS_MAXIMUM = 5
REFUS = {401, 403, 429, 503}
DISPARUE = {404, 410}


def lire_une(fonds, ligne):
    """Vrai si le site a répondu, faux s'il refuse : plusieurs refus de suite arrêtent la collecte."""
    try:
        fonds.ranger(ligne["url"], completer(presenter(ligne)))
    except httpx.HTTPStatusError as erreur:
        if erreur.response.status_code in DISPARUE:
            fonds.ranger(ligne["url"])
        return erreur.response.status_code not in REFUS
    except httpx.HTTPError:
        return True
    except (ValueError, KeyError, AttributeError):
        fonds.ranger(ligne["url"])
    return True


def mettre_a_jour(fonds, lignes, notes):
    """Retire les annonces dépubliées et rend celles qui restent à lire. Un relevé tronqué ne vide jamais le fonds."""
    publiees, connues = {ligne["url"]: ligne for ligne in lignes}, fonds.connues()
    if len(publiees) > len(connues) / 2:
        fonds.retirer(connues - publiees.keys())
    attente = sorted((ligne for url, ligne in publiees.items() if url not in connues), key=lambda ligne: ligne["date"], reverse=True)
    return sorted(attente, key=lambda ligne: -notes.get(ligne["url"], 0))


def collecter(stockage, cle, lignes, duree):
    fonds = Fonds(stockage, cle)
    attente = mettre_a_jour(fonds, lignes, stockage.lire("priorites", cle, defaut={}))
    fin, refus, lues = time.monotonic() + duree, 0, 0
    for ligne in attente:
        depart = time.monotonic()
        if refus == REFUS_MAXIMUM or depart > fin:
            break
        refus = 0 if lire_une(fonds, ligne) else refus + 1
        lues += 1
        if lues % ETAPE == 0:
            fonds.deposer(len(attente) - lues)
        time.sleep(max(0, INTERVALLE - (time.monotonic() - depart)))
    fonds.deposer(len(attente) - lues)
