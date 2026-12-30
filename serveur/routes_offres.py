"""Ce qu'une personne demande pour une de ses offres : un texte adapté, des contacts."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request

from serveur import contacts
from serveur.acces import Donnees, Moi
from serveur.annuaire import Sature
from serveur.taches import commencer

routes = APIRouter(prefix="/api/moi/offres/{identifiant}")


def choisie(identifiant: str, cle: Moi, stockage: Donnees):
    contenu = stockage.lire("personnes", cle, "contenu", defaut={"offres": []})
    offre = next((offre for offre in contenu["offres"] if offre["id"] == identifiant), None)
    if not offre:
        raise HTTPException(404, "Offre introuvable.")
    return offre


Offre = Annotated[dict, Depends(choisie)]


@routes.post("/texte")
def rediger(offre: Offre, cle: Moi, stockage: Donnees, requete: Request):
    if commencer(stockage, cle, offre["id"][:8]):
        requete.app.state.rediger(cle, offre["id"])


@routes.post("/contacts")
def chercher(offre: Offre, cle: Moi, stockage: Donnees):
    if not contacts.permis(stockage, cle):
        raise HTTPException(429, "Beaucoup de recherches aujourd'hui, reprends demain.")
    try:
        contacts.reperer(stockage, cle, offre)
    except Sature as erreur:
        raise HTTPException(503, str(erreur)) from erreur


@routes.delete("/contacts/{contact}")
def ecarter(contact: str, offre: Offre, cle: Moi, stockage: Donnees):
    contacts.ecarter(stockage, cle, offre["id"][:8], contact)
