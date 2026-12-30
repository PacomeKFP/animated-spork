"""Recherche de personnes sur le web, sans compte : Exa ouvre son moteur aux agents avec un quota gratuit."""

import hashlib
import json
import threading
import time

import httpx

from serveur.annonces import ANONYME
from serveur.intitules import alleger
from serveur.plateformes import ouvrir_cle
from serveur.profils import lire_resultats

ADRESSE = "https://mcp.exa.ai/mcp"
ENTETES = {"Accept": "application/json, text/event-stream"}
RESULTATS = 8
VALIDITE = 30 * 86_400
PAUSES = (0, 6, 10)
verrou = threading.Lock()


class Sature(RuntimeError):
    pass


def demander(requete, but, cle):
    outil = {"name": "web_search_exa", "arguments": {"query": requete, "objective": but, "numResults": RESULTATS}}
    corps = {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": outil}
    reponse = httpx.post(ADRESSE, json=corps, headers=ENTETES | ({"x-api-key": cle} if cle else {}), timeout=40).raise_for_status()
    return json.loads(next(ligne[5:] for ligne in reversed(reponse.text.splitlines()) if ligne.startswith("data:")))["result"]


def interroger(requete, but, cle=""):
    """Une recherche à la fois : le quota gratuit accepte quelques demandes de suite, puis veut une courte pause."""
    with verrou:
        for pause in PAUSES:
            time.sleep(pause)
            try:
                recu = demander(requete, but, cle)
            except (httpx.HTTPError, StopIteration, KeyError, json.JSONDecodeError) as erreur:
                raise Sature("La recherche de contacts ne répond pas pour l'instant.") from erreur
            if not recu.get("isError"):
                return lire_resultats("\n".join(bloc.get("text", "") for bloc in recu["content"]))
    raise Sature("La recherche gratuite a atteint sa limite, réessaie dans quelques minutes.")


def chercher(stockage, requete, but):
    """La même recherche ne part qu'une fois par mois, pour toutes les offres et toutes les personnes."""
    empreinte = hashlib.sha256(requete.encode()).hexdigest()[:20]
    connue = stockage.lire("annuaire", empreinte)
    if not connue or connue["date"] < time.time() - VALIDITE:
        connue = {"date": time.time(), **interroger(requete, but, ouvrir_cle(stockage, "exa"))}
        stockage.ecrire("annuaire", empreinte, valeur=connue)
    return connue


def purger(stockage):
    """Aucun nom n'est gardé plus longtemps que la durée d'une recherche."""
    for empreinte in stockage.lister("annuaire"):
        if stockage.lire("annuaire", empreinte)["date"] < time.time() - VALIDITE:
            stockage.supprimer("annuaire", empreinte)


def formuler(offre):
    entreprise, ville, metier = offre["entreprise"], offre["lieu"].split(",")[0], alleger(offre["titre"])
    present = f"Personnes en poste aujourd'hui chez {entreprise}, à {ville} ou tout près. Écarter les anciens salariés et les autres villes."
    return [
        (f"category:people chargé de recrutement ou responsable ressources humaines chez {entreprise} à {ville}", present),
        (f"category:people responsable ou manager {metier} chez {entreprise} à {ville}", present),
        (f"publication LinkedIn : {entreprise} recrute à {ville}, {metier}, rejoindre mon équipe", f"Publications de salariés de {entreprise} qui recrutent."),
    ]


def trouver(stockage, offre):
    if offre["entreprise"] == ANONYME:
        return [], []
    lots = [chercher(stockage, *demande) for demande in formuler(offre)]
    return [profil for lot in lots for profil in lot["profils"]], [publication for lot in lots for publication in lot["publications"]]
