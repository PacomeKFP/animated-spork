"""Sites carrière hébergés par Greenhouse et Lever, entreprise par entreprise."""

import csv
import io
import re
import time
from concurrent.futures import ThreadPoolExecutor

from serveur.annonces import clarifier, obtenir

ENTREPRISES = "https://raw.githubusercontent.com/kalil0321/ats-scrapers/main/ats-companies/{}.csv"
FRANCE = re.compile(r"\bfrance\b|\b(paris|lyon|lille|nantes|toulouse|bordeaux|marseille|rennes|grenoble|montpellier|strasbourg)\b(?!, [A-Z]{2}\b)", re.I)
DUREE = 240
TRANCHES = {"greenhouse": 400, "lever": 2_300}
REPERES = {"greenhouse": ["mirakl", "dataiku", "algolia", "datadog"], "lever": ["pigment", "swile"]}


def greenhouse(societe):
    base = f"https://boards-api.greenhouse.io/v1/boards/{societe}/jobs"
    for offre in obtenir(base).json()["jobs"]:
        yield offre["absolute_url"], offre["title"], offre["location"]["name"], offre["updated_at"], f"{base}/{offre['id']}"


def lever(societe):
    base = f"https://api.lever.co/v0/postings/{societe}"
    for offre in obtenir(base, params={"mode": "json"}).json():
        date = time.strftime("%Y-%m-%d", time.gmtime(offre["createdAt"] / 1000))
        yield offre["hostedUrl"], offre["text"], offre["categories"].get("location") or "", date, f"{base}/{offre['id']}"


SITES_CARRIERE = {"greenhouse": greenhouse, "lever": lever}


def essayer(cle, societe, fin):
    if time.monotonic() > fin:
        return []
    try:
        return [(societe, *offre) for offre in SITES_CARRIERE[cle](societe) if FRANCE.search(offre[2])]
    except Exception as erreur:
        print(societe, str(erreur)[:80])
        return []


def choisir(cle, connues):
    toutes = [ligne["slug"] for ligne in csv.DictReader(io.StringIO(obtenir(ENTREPRISES.format(cle)).text))]
    jour, tranche = int(time.time() // 86_400), TRANCHES[cle]
    debut = jour * tranche % len(toutes)
    return list(dict.fromkeys([*REPERES[cle], *connues, *(toutes + toutes)[debut : debut + tranche]]))


def lire_carrieres(cle, connues):
    societes, fin = choisir(cle, connues), time.monotonic() + DUREE
    with ThreadPoolExecutor(12) as equipe:
        lus = [offre for lot in equipe.map(lambda societe: essayer(cle, societe, fin), societes) for offre in lot]
    for societe, url, titre, lieu, date, detail in lus:
        yield {"url": url, "titre": titre, "entreprise": clarifier(societe).title(), "lieu": lieu, "date": date[:10], "detail": detail}
