"""Catalogue quotidien : intitulés de toutes les offres publiées par chaque plateforme."""

import csv
import gzip
import re
import time
from concurrent.futures import ThreadPoolExecutor

from serveur.annonces import clarifier, obtenir
from serveur.carrieres import lire_carrieres

ENTREE = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>(?:\s*<lastmod>([^<]+))?")
ANCIENNETE = 100 * 86_400
PLANS = {
    "letudiant": ([f"https://jobs-stages.letudiant.fr/sitemaps/jobs-{rang}.xml" for rang in (1, 2)], r"/entreprises/([^/]+)/offres/([^/]+)"),
    "jungle": (
        [f"https://www.welcometothejungle.com/sitemaps/job-listings.{rang}.xml.gz" for rang in range(8)],
        r"/fr/companies/([^/]+)/jobs/([^/]+?)(?:_\w+)?$",
    ),
    "stagefr": (["https://www.stage.fr/sitemap-offres.xml"], r"/job/\d+/()([^/]+)"),
    "jeudis": (["https://lesjeudis.com/sitemap/offre.xml"], r"/offers/()(.+)-[0-9a-f]{8}$"),
    "makesense": (["https://jobs.makesense.org/sitemap-jobs.xml"], r"/fr/jobs/()(.+)-\w{20}$"),
    "engagement": (["https://www.engagement-jeunes.com/fr/sitemap-index-poste.xml"], r"/detail-offre/\d+/()(.+)\.html"),
}


def telecharger(adresse):
    octets = obtenir(adresse).content
    texte = (gzip.decompress(octets) if octets[:2] == b"\x1f\x8b" else octets).decode("utf-8", "replace")
    entrees = ENTREE.findall(texte)
    if "<sitemapindex" not in texte[:400]:
        return entrees
    with ThreadPoolExecutor(6) as equipe:
        return [entree for lot in equipe.map(telecharger, [url for url, _ in entrees]) for entree in lot]


def lire_plan(cle):
    adresses, motif = PLANS[cle]
    limite = time.strftime("%Y-%m-%d", time.gmtime(time.time() - ANCIENNETE))
    for adresse in adresses:
        for url, date in telecharger(adresse):
            trouve = re.search(motif, url)
            if trouve and (date or "9") >= limite:
                yield {"url": url, "titre": clarifier(trouve[2]), "entreprise": clarifier(trouve[1]), "lieu": "", "date": date[:10], "detail": ""}


def collecter(dossier, cle):
    connues = {ligne["detail"].split("/")[-2 - (cle == "greenhouse")] for ligne in lire(dossier, [cle]) if ligne["detail"]}
    lignes = list(lire_plan(cle) if cle in PLANS else lire_carrieres(cle, sorted(connues)))
    dossier.mkdir(parents=True, exist_ok=True)
    provisoire = dossier / f"{cle}.tmp"
    with provisoire.open("w", encoding="utf-8", newline="") as fichier:
        redacteur = csv.DictWriter(fichier, ["url", "titre", "entreprise", "lieu", "date", "detail"], delimiter="\t")
        redacteur.writeheader()
        redacteur.writerows(lignes)
    if lignes:
        provisoire.replace(dossier / f"{cle}.tsv")
    return len(lignes)


def lire(dossier, cles):
    for cle in cles:
        chemin = dossier / f"{cle}.tsv"
        if chemin.exists():
            with chemin.open(encoding="utf-8", newline="") as fichier:
                yield from (ligne | {"plateforme": cle} for ligne in csv.DictReader(fichier, delimiter="\t"))
