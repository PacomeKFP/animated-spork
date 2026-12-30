"""Pages de candidature déjà rencontrées : ce qu'elles demandent et d'où viennent les réponses, sans aucune donnée personnelle."""

import hashlib
import re
import time
from functools import reduce
from urllib.parse import urlsplit

from serveur.textes import simplifier

PERSONNEL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+|\+?\d(?:[ .-]?\d){7,}")
CACHE = "[retiré]"
PARTICULES = {"des", "les", "van", "von", "del", "dos"}


def lire_site(adresse):
    return (urlsplit(adresse).hostname or "").removeprefix("www.")


def ranger(site):
    return re.sub(r"[^\w-]+", "-", site)[:80]


def epurer(valeur, nom):
    """Retire partout le nom de la personne, les adresses e-mail et les numéros qu'un agent aurait notés par erreur."""
    if isinstance(valeur, str):
        noms = [mot for mot in nom.split() if len(mot) > 2 and mot.lower() not in PARTICULES]
        return reduce(lambda texte, mot: re.sub(rf"\b{re.escape(mot)}\b", CACHE, texte, flags=re.I), noms, PERSONNEL.sub(CACHE, valeur))
    if isinstance(valeur, list):
        return [epurer(element, nom) for element in valeur]
    return {cle: epurer(element, nom) for cle, element in valeur.items()} if isinstance(valeur, dict) else valeur


def lister(stockage, dossier):
    return {cle: stockage.lire("formulaires", dossier, cle) for cle in stockage.lister("formulaires", dossier)}


def noter(stockage, page, nom):
    """Range la page avec celles du même site ; une page déjà connue est complétée. Rend sa place et les pages connues avant elle."""
    page = epurer(page, nom)
    site = lire_site(page["adresse"])
    dossier = ranger(site)
    connues = lister(stockage, dossier)
    contenu = " ".join([simplifier(page["titre"]), *(simplifier(champ["libelle"]) for champ in page["champs"])])
    cle = hashlib.sha256(contenu.encode()).hexdigest()[:16]
    vus = connues.get(cle, {"vus": 0})["vus"] + 1
    stockage.ecrire("formulaires", dossier, cle, valeur=page | {"site": site, "vus": vus, "date": int(time.time())})
    return (dossier, cle), connues


def exporter(stockage):
    """Toutes les pages, avec leur image quand elle a pu être prise."""
    for dossier in stockage.lister("formulaires"):
        for cle, page in lister(stockage, dossier).items():
            yield page | {"photo": stockage.lire("photos", dossier, cle)}


def compter(stockage):
    pages = [page for dossier in stockage.lister("formulaires") for page in lister(stockage, dossier).values()]
    return {"sites": len({page["site"] for page in pages}), "pages": len(pages), "champs": sum(len(page["champs"]) for page in pages)}
