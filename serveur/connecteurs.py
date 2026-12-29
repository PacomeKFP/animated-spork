"""Plateformes interrogées par mots-clés : chaque fonction rend des annonces pour un mot et un contrat."""

import re
from functools import cache

from serveur.annonces import NOMS, annonce, obtenir
from serveur.lieux import departement_nuts, reperes
from serveur.textes import depuis_html

EURES = "https://europa.eu/eures/api/jv-searchengine/public/jv-search/search"
EURES_VIDE = dict.fromkeys(
    ["occupationUris", "skillUris", "requiredExperienceCodes", "positionScheduleCodes", "sectorCodes", "educationAndQualificationLevelCodes"]
    + ["positionOfferingCodes", "euresFlagCodes", "otherBenefitsCodes", "requiredLanguages"],
    [],
)
JEUNES = "https://www.1jeune1solution.gouv.fr"
MOTS = {"stage": ["stage", "stagiaire"], "alternance": ["alternance", "apprenti"], "emploi": [""]}
FREEWORK = {"stage": ["internship"], "alternance": ["apprenticeship"], "emploi": ["permanent", "fixed-term"]}
ADZUNA = "https://api.adzuna.com/v1/api/jobs/fr/search/1"


def eures(mot, contrat, _):
    for nature in MOTS[contrat]:
        termes = [{"keyword": terme, "specificSearchCode": "TITLE"} for terme in (nature, mot) if terme]
        corps = {"resultsPerPage": 50, "page": 1, "sortSearch": "BEST_MATCH", "keywords": termes, "locationCodes": ["fr"], "publicationPeriod": None}
        for offre in obtenir(EURES, corps | EURES_VIDE | {"sessionId": "candidatures", "requestLanguage": "fr"}).json()["jvs"]:
            departement = departement_nuts(next(iter(offre["locationMap"].get("FR") or [""])))
            url = f"https://europa.eu/eures/portal/jv-se/jv-details/{offre['id']}?lang=fr"
            suite = {"contrat": NOMS[contrat], "description": depuis_html(offre["description"])}
            lieu = reperes()[1].get(departement, "France")
            yield annonce(url, offre["title"], (offre.get("employer") or {}).get("name"), lieu, **suite) | {"departement": departement}


@cache
def version_jeunes():
    return re.search(r'"buildId":"([^"]+)"', obtenir(f"{JEUNES}/stages").text)[1]


def jeunes(mot, contrat, _):
    if contrat != "stage":
        return
    base = f"{JEUNES}/_next/data/{version_jeunes()}/stages"
    for page in (1, 2, 3):
        resultats = obtenir(f"{base}.json", params={"motCle": mot, "page": page}).json()["pageProps"].get("resultats") or {}
        for offre in resultats.get("resultats", []):
            lieu = ", ".join(filter(None, offre.get("localisationFiltree") or []))
            detail = "" if offre["source"] == "jobteaser" else f"{base}/{offre['slug']}.json?id={offre['slug']}"
            suite = {"contrat": "Stage", "debut": offre.get("dateDeDebutMin"), "detail": detail, "relais": offre["source"]}
            yield annonce(f"{JEUNES}/stages/{offre['slug']}", offre["titre"], offre["nomEmployeur"], lieu, **suite)


def workable(mot, contrat, _):
    nature = MOTS[contrat][0]
    for offre in obtenir("https://jobs.workable.com/api/v1/jobs", params={"query": f"{nature} {mot}".strip(), "location": "France"}).json()["jobs"]:
        lieu = (offre.get("location") or {}).get("city") or ""
        texte = depuis_html("".join(offre.get(partie) or "" for partie in ("description", "requirementsSection", "benefitsSection")))
        suite = {"contrat": offre.get("employmentType"), "publiee": (offre.get("created") or "")[:10], "description": texte}
        yield annonce(offre["url"], offre["title"], (offre.get("company") or {}).get("title"), lieu, **suite)


def smartrecruiters(mot, contrat, _):
    nature = MOTS[contrat][0]
    for debut in (0, 100):
        parametres = {"keyword": f"{nature} {mot}".strip(), "limit": 100, "offset": debut}
        for offre in obtenir("https://jobs.smartrecruiters.com/sr-jobs/search", params=parametres).json()["content"]:
            if offre["location"].get("country") == "fr":
                detail = f"https://api.smartrecruiters.com/v1/companies/{offre['company']['identifier']}/postings/{offre['id']}"
                url = f"https://jobs.smartrecruiters.com/{offre['company']['identifier']}/{offre['id']}"
                yield annonce(url, offre["name"], offre["company"]["name"], offre["location"].get("city"), detail=detail, publiee=offre["releasedDate"][:10])


def freework(mot, contrat, _):
    for nature in FREEWORK[contrat]:
        parametres = {"searchKeywords": mot, "contracts": nature, "itemsPerPage": 50, "page": 1}
        for offre in obtenir("https://www.free-work.com/api/job_postings", params=parametres).json()["hydra:member"]:
            lieu, metier = offre.get("location") or {}, (offre.get("job") or {}).get("slug", "offre")
            texte = depuis_html(f"{offre['description']}<h3>Profil</h3>{offre.get('candidateProfile') or ''}")
            suite = {"contrat": NOMS[contrat], "publiee": offre["publishedAt"][:10], "expire": (offre.get("expiredAt") or "")[:10] or None}
            url = f"https://www.free-work.com/fr/tech-it/{metier}/job-mission/{offre['slug']}"
            yield annonce(url, offre["title"], (offre.get("company") or {}).get("name"), lieu.get("locality") or "", description=texte, **suite)


def adzuna(mot, contrat, acces):
    nature = MOTS[contrat][0]
    parametres = {"app_id": acces["identifiant"], "app_key": acces["secret"], "what": f"{nature} {mot}".strip(), "results_per_page": 50}
    for offre in obtenir(ADZUNA, params=parametres).json()["results"]:
        suite = {"publiee": offre["created"][:10], "description": depuis_html(offre["description"])}
        lieu = offre["location"]["display_name"]
        yield annonce(offre["redirect_url"], depuis_html(offre["title"]), offre["company"].get("display_name"), lieu, **suite)


def jooble(mot, contrat, acces):
    nature = MOTS[contrat][0]
    for offre in obtenir(f"https://fr.jooble.org/api/{acces['secret']}", {"keywords": f"{nature} {mot}".strip(), "location": "France"}).json()["jobs"]:
        suite = {"contrat": offre.get("type"), "publiee": offre["updated"][:10], "description": depuis_html(offre["snippet"])}
        yield annonce(offre["link"], depuis_html(offre["title"]), offre.get("company"), offre.get("location"), **suite)
