"""Routes de l'administrateur."""

from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Form, HTTPException, Request, UploadFile

from serveur import apparence, personnes, plateformes, reglages, rythme
from serveur.acces import Donnees, Existante, admin
from serveur.demandes import Annonce, Apparence

Accord = Annotated[Literal["féminin", "masculin", "neutre"], Form()]
POIDS_MAXIMUM = 10_000_000
routes = APIRouter(prefix="/api/admin", dependencies=[Depends(admin)])


@routes.get("")
def tableau(stockage: Donnees):
    themes = stockage.lire("themes", defaut=[])
    return {
        "personnes": personnes.lister(stockage),
        "plateformes": plateformes.montrer(stockage),
        "ia": reglages.montrer_ia(stockage),
        "themes": themes,
        "rythme": rythme.lire_rythme(stockage),
    }


@routes.post("/personnes")
def ajouter(requete: Request, stockage: Donnees, fichier: UploadFile, objectif: Annotated[str, Form(max_length=600)] = "", accord: Accord = "neutre"):
    octets = fichier.file.read(POIDS_MAXIMUM + 1)
    if len(octets) > POIDS_MAXIMUM:
        raise HTTPException(413, "Fichier trop lourd : 10 Mo maximum.")
    try:
        cle = personnes.creer(stockage, fichier.filename or "cv", octets, objectif, accord)
    except ValueError as erreur:
        raise HTTPException(422, str(erreur)) from erreur
    except Exception as erreur:
        raise HTTPException(422, "Ce fichier est illisible.") from erreur
    requete.app.state.lancer(cle)
    return cle


@routes.put("/personnes/{cle}/apparence")
def habiller(requete: Request, stockage: Donnees, cle: Existante, demande: Apparence):
    apparence.deposer(stockage, cle, demande.model_dump())
    requete.app.state.habiller(cle)


@routes.post("/personnes/{cle}/actualiser")
def actualiser(requete: Request, stockage: Donnees, cle: Existante):
    personnes.attendre(stockage, cle)
    requete.app.state.lancer(cle)


@routes.post("/personnes/{cle}/annonces")
def coller(requete: Request, stockage: Donnees, cle: Existante, annonce: Annonce):
    if not stockage.lire("personnes", cle, "contenu"):
        raise HTTPException(409, "Le CV de cette personne n'est pas encore analysé.")
    personnes.attendre(stockage, cle)
    requete.app.state.lancer(cle, annonce.model_dump())


@routes.post("/personnes/{cle}/lien")
def renouveler(stockage: Donnees, cle: Existante):
    personnes.renouveler(stockage, cle)


@routes.delete("/personnes/{cle}")
def supprimer(stockage: Donnees, cle: Existante):
    stockage.supprimer("personnes", cle)
