"""Télécharge le sitemap public de JobTeaser et retient les offres proches d'un profil."""

import json
import re
import sys
import time
import urllib.request
from pathlib import Path

INDEX = "https://assets-cf.jobteaser.com/sitemaps/sitemap.xml"
ENTREE = re.compile(r"<url><loc>([^<]+)</loc><lastmod>([^<]+)")
OFFRE = re.compile(r"/(\w\w)/job-offers/([0-9a-f-]{36})-(.+)$")
LANGUES = {"fr", "en"}
IDENTITE = {"User-Agent": "catalogue-offres/1.0"}


def telecharger(url):
    requete = urllib.request.Request(url, headers=IDENTITE)
    with urllib.request.urlopen(requete, timeout=60) as reponse:
        return reponse.read().decode("utf-8")


def lire_catalogue():
    sitemaps = re.findall(r"<loc>([^<]+job_ads[^<]+)", telecharger(INDEX))
    for sitemap in sitemaps:
        yield from ENTREE.findall(telecharger(sitemap))
        time.sleep(1)


def contient(motif, titre):
    return re.search(rf"(?:^|-)(?:{motif})(?:-|$)", titre) is not None


def noter(titre, profil):
    if not contient(profil["obligatoires"], titre) or contient(profil["exclus"], titre):
        return 0
    return sum(poids for motif, poids in profil["poids"].items() if contient(motif, titre))


def selectionner(entrees, profil):
    retenues = []
    for url, date in entrees:
        langue, identifiant, titre = OFFRE.search(url).groups()
        note = noter(titre, profil)
        if langue in LANGUES and note >= profil["socle"]:
            retenues.append({"id": identifiant, "note": note, "titre": titre, "date": date[:10], "url": url})
    return sorted(retenues, key=lambda offre: (-offre["note"], offre["titre"]))


def main(dossier):
    profil = json.loads((dossier / "profil.json").read_text(encoding="utf-8"))
    entrees = list(lire_catalogue())
    retenues = selectionner(entrees, profil)
    selection = json.dumps(retenues[: profil["maximum"]], ensure_ascii=False, indent=2)
    (dossier / "selection.json").write_text(selection, encoding="utf-8")
    print(f"{len(entrees)} offres lues, {len(retenues)} proches du profil")


if __name__ == "__main__":
    main(Path(sys.argv[1] if len(sys.argv) > 1 else "data"))
