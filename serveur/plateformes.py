"""Plateformes d'offres : accès, activation et état, sans jamais renvoyer un secret."""

from serveur import connecteurs
from serveur.coffre import chiffrer, dechiffrer
from serveur.france_travail import france_travail

CATALOGUES = {
    "letudiant": ("L'Etudiant", "jobs-stages.letudiant.fr"),
    "jungle": ("Welcome to the Jungle", "welcometothejungle.com"),
    "engagement": ("Engagement Jeunes", "engagement-jeunes.com"),
    "stagefr": ("stage.fr", "stage.fr"),
    "jeudis": ("LesJeudis", "lesjeudis.com"),
    "makesense": ("Makesense Jobs", "jobs.makesense.org"),
    "greenhouse": ("Sites carrière Greenhouse", "greenhouse.io"),
    "lever": ("Sites carrière Lever", "lever.co"),
}
RECHERCHES = {
    "jeunes": ("1jeune1solution, avec HelloWork et stage.fr", "1jeune1solution.gouv.fr", connecteurs.jeunes),
    "eures": ("EURES, offres de France Travail et d'Europe", "europa.eu/eures", connecteurs.eures),
    "smartrecruiters": ("SmartRecruiters", "jobs.smartrecruiters.com", connecteurs.smartrecruiters),
    "workable": ("Workable", "jobs.workable.com", connecteurs.workable),
    "freework": ("Free-Work", "free-work.com", connecteurs.freework),
}
AVEC_CLE = {
    "francetravail": ("France Travail", "francetravail.io", france_travail),
    "adzuna": ("Adzuna", "developer.adzuna.com", connecteurs.adzuna),
    "jooble": ("Jooble", "jooble.org/api/about", connecteurs.jooble),
}
SERVICES = {"exa": ("Exa, recherche de contacts", "dashboard.exa.ai/mcp-key")}
NOMS = {cle: valeurs[0].split(",")[0] for cle, valeurs in (CATALOGUES | RECHERCHES | AVEC_CLE | SERVICES).items()}
FERMEES = ["HelloWork", "APEC", "Indeed", "LinkedIn", "JobTeaser", "Cadremploi", "Monster", "ChooseYourBoss", "Kapstages", "VIE Business France"]
VIDE = {"active": True, "identifiant": "", "secret": ""}


def reglage(stockage, cle):
    return VIDE | stockage.lire("plateformes", defaut={}).get(cle, {})


def ouvrir_cle(stockage, cle):
    return dechiffrer(reglage(stockage, cle)["secret"])


def montrer(stockage):
    volumes = stockage.lire("volumes", defaut={})
    genres = {"catalogue": CATALOGUES, "recherche": RECHERCHES, "cle": AVEC_CLE | SERVICES}

    def decrire(cle, genre, nom, site):
        choix = reglage(stockage, cle)
        return (
            {"cle": cle, "genre": genre, "nom": nom, "site": site, "volume": volumes.get(cle), "lues": stockage.lire("fonds", cle, defaut={}).get("lues", 0)}
            | choix
            | {"secret": "", "ouverte": bool(choix["secret"])}
        )

    ouvertes = [decrire(cle, genre, *valeurs[:2]) for genre, liste in genres.items() for cle, valeurs in liste.items()]
    return {"ouvertes": ouvertes, "fermees": FERMEES, "date": volumes.get("date")}


def enregistrer(stockage, cle, demande):
    ancien = reglage(stockage, cle)
    secret = chiffrer(demande.secret) or ancien["secret"]
    stockage.ecrire("plateformes", valeur=stockage.lire("plateformes", defaut={}) | {cle: demande.model_dump() | {"secret": secret}})


def actives(stockage):
    catalogues = [cle for cle in CATALOGUES if reglage(stockage, cle)["active"]]
    acces = {cle: reglage(stockage, cle) for cle in RECHERCHES | AVEC_CLE}
    pretes = {cle: choix for cle, choix in acces.items() if choix["active"] and (cle in RECHERCHES or choix["secret"])}
    fonctions = {cle: ((RECHERCHES | AVEC_CLE)[cle][2], choix | {"secret": dechiffrer(choix["secret"])}) for cle, choix in pretes.items()}
    return catalogues, fonctions
