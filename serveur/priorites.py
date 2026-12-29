"""Ordre de lecture des annonces : les métiers des personnes inscrites d'abord, puis de proche en proche."""

from serveur.fonds import Fonds
from serveur.sens import comparer
from serveur.tri import nature

AVANCE = {"stage": 0.4, "alternance": 0.2, "emploi": 0}
DOMAINES = ["Ingénieur", "Informatique", "Data et intelligence artificielle", "Cybersécurité"]


def contrat_probable(ligne):
    return "stage" if ligne["plateforme"] == "stagefr" else nature(ligne["titre"])


def metiers_vises(stockage):
    contenus = [stockage.lire("personnes", cle, "contenu", defaut={}) for cle in stockage.lister("personnes")]
    familles = {famille["nom"] for contenu in contenus for famille in (contenu.get("cv") or {}).get("familles", {}).values()}
    return sorted(familles.union(DOMAINES, *(contenu.get("recherche", {}).get("mots", [])[:6] for contenu in contenus)))


def ordonner(stockage, cle, lignes):
    connues = Fonds(stockage, cle).connues()
    attente = {ligne["url"]: ligne for ligne in lignes if ligne["url"] not in connues}
    if not attente:
        return 0
    proches = comparer([ligne["titre"] for ligne in attente.values()], metiers_vises(stockage)).max(axis=1)
    notes = {url: round(float(proche) + AVANCE[contrat_probable(ligne)], 3) for (url, ligne), proche in zip(attente.items(), proches, strict=True)}
    stockage.ecrire("priorites", cle, valeur=notes)
    return len(notes)
