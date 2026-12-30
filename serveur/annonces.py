"""Forme commune des annonces, téléchargement mesuré et lecture des pages d'offres."""

import hashlib
import json
import re
import threading
import time
from datetime import date
from urllib.parse import unquote, urlsplit

import httpx

from serveur.lieux import situer
from serveur.textes import contient, depuis_html

ANONYME = "Entreprise non précisée"
IDENTITE = {"User-Agent": "candidatures/1.0", "Accept-Language": "fr"}
PAUSES = {"jobs-stages.letudiant.fr": 2, "jobs.makesense.org": 1}
VIDE = dict.fromkeys(["contrat", "pays", "debut", "salaire", "teletravail", "expire", "publiee", "source"]) | {"simplifiee": False, "description": ""}
CONTRATS = {
    "stage": ["stage", "stages", "stagiaire", "intern", "internship", "trainee"],
    "alternance": ["alternance", "alternant", "alternante", "apprenti", "apprentie", "apprentissage", "apprentice", "apprenticeship"],
}
NOMS = {"stage": "Stage", "alternance": "Alternance", "emploi": "Emploi"}
DONNEES = re.compile(r"<script[^>]*application/ld\+json[^>]*>(.*?)</script>", re.S | re.I)
PROCHE = re.compile(r"france|paris|lyon|lille|toulouse|nantes|bordeaux|marseille|remote|distance|télétravail", re.I)
passages, verrou = {}, threading.Lock()


def annonce(url, titre, entreprise, lieu, **reste):
    lieu = " ".join((lieu or "").split()).replace(" ,", ",")
    commune = situer(lieu)
    identifiant = hashlib.sha256(url.encode()).hexdigest()[:20]
    fixe = {"id": identifiant, "url": url, "titre": titre.strip(), "entreprise": entreprise or ANONYME, "lieu": lieu}
    pays = None if commune or not lieu or PROCHE.search(lieu) else "Étranger"
    return VIDE | fixe | {"departement": commune["departement"] if commune else "", "pays": pays} | reste


def clarifier(morceau):
    return re.sub(r"[-_]+", " ", unquote(morceau)).strip()


def patienter(hote):
    with verrou:
        depart = max(time.monotonic(), passages.get(hote, 0))
        passages[hote] = depart + PAUSES.get(hote, 0)
    time.sleep(max(0, depart - time.monotonic()))


def obtenir(url, corps=None, **options):
    patienter(urlsplit(url).hostname)
    entetes = IDENTITE | options.pop("headers", {})
    reponse = httpx.request("POST" if corps else "GET", url, json=corps, headers=entetes, timeout=25, follow_redirects=True, **options)
    reponse.raise_for_status()
    return reponse


def est_close(offre):
    """La date de clôture est passée : le site garde souvent la page, sans permettre de postuler."""
    return bool(offre.get("expire")) and offre["expire"] < date.today().isoformat()


def contrat_de(offre):
    intitule = f"{offre['titre']} {offre['contrat'] or ''}"
    return next((nom for nom, mots in CONTRATS.items() if any(contient(intitule, mot, exact=True) for mot in mots)), "emploi")


def nommer_contrat(offre):
    brut = offre["contrat"] or ""
    nature = contrat_de(offre)
    return brut if nature == "emploi" and re.search(r"cdi|cdd|int[ée]rim|ind[ée]pendant", brut, re.I) else NOMS[nature]


def premier(valeur):
    return (valeur[0] if valeur else {}) if isinstance(valeur, list) else (valeur or {})


def trouver_publication(page):
    for bloc in DONNEES.findall(page):
        try:
            contenu = json.loads(bloc, strict=False)
        except json.JSONDecodeError:
            continue
        candidats = contenu if isinstance(contenu, list) else contenu.get("@graph", [contenu])
        yield from (objet for objet in candidats if isinstance(objet, dict) and objet.get("@type") == "JobPosting")


def lire_adresse(publication):
    adresse = premier(premier(publication.get("jobLocation")).get("address"))
    if isinstance(adresse, str):
        return adresse
    return ", ".join(str(adresse[nom]) for nom in ("addressLocality", "postalCode") if adresse.get(nom))


def lire_page(url, source):
    publication = next(trouver_publication(obtenir(url).text), None)
    if not publication:
        return None
    contrat = publication.get("employmentType") or ""
    suite = {
        "contrat": " ".join(contrat) if isinstance(contrat, list) else contrat,
        "publiee": (publication.get("datePosted") or "")[:10],
        "expire": (publication.get("validThrough") or "")[:10] or None,
        "description": depuis_html(publication.get("description") or ""),
        "source": source,
    }
    return annonce(url, depuis_html(publication["title"]), premier(publication.get("hiringOrganization")).get("name"), lire_adresse(publication), **suite)
