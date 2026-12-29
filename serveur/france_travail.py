"""Offres de France Travail, avec les identifiants gratuits de francetravail.io."""

import httpx

from serveur.annonces import annonce, obtenir

JETON = "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=/partenaire"
RECHERCHE = "https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search"


def ouvrir_acces(acces):
    demande = {"grant_type": "client_credentials", "client_id": acces["identifiant"], "client_secret": acces["secret"]}
    reponse = httpx.post(JETON, data=demande | {"scope": "api_offresdemploiv2 o2dsoffre"}, timeout=30)
    reponse.raise_for_status()
    return {"Authorization": f"Bearer {reponse.json()['access_token']}"}


def lire(offre):
    entreprise = offre.get("entreprise", {}).get("nom") or "Entreprise non précisée"
    url = offre.get("origineOffre", {}).get("urlOrigine") or f"https://candidat.francetravail.fr/offres/recherche/detail/{offre['id']}"
    suite = {"contrat": offre.get("typeContratLibelle"), "salaire": offre.get("salaire", {}).get("libelle"), "pays": "France"}
    return annonce(url, offre["intitule"], entreprise, offre["lieuTravail"]["libelle"], description=offre.get("description", ""), **suite)


def france_travail(mot, contrat, acces):
    entetes = ouvrir_acces(acces)
    nature = {"stage": "stage ", "alternance": "alternance "}.get(contrat, "")
    reponse = obtenir(RECHERCHE, params={"motsCles": f"{nature}{mot}", "range": "0-99"}, headers=entetes)
    yield from (lire(offre) for offre in (reponse.json()["resultats"] if reponse.content else []))
