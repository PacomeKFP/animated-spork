"""Routes de l'administrateur."""

from typing import Annotated, Literal

from fastapi import APIRouter, Body, Depends, Form, HTTPException, Request, UploadFile

from serveur import personnes, plateformes, reglages
from serveur.acces import Donnees, Existante, admin
from serveur.demandes import Annonce, Ia, Plateforme, Theme
from serveur.moteur import EchecIa, messages

Accord = Annotated[Literal["féminin", "masculin", "neutre"], Form()]
POIDS_MAXIMUM = 10_000_000
routes = APIRouter(prefix="/api/admin", dependencies=[Depends(admin)])


@routes.get("")
def tableau(stockage: Donnees):
    themes = stockage.lire("themes", defaut=[])
    return {"personnes": personnes.lister(stockage), "plateformes": plateformes.montrer(stockage), "ia": reglages.montrer_ia(stockage), "themes": themes}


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


@routes.put("/plateformes/{cle}")
def regler_plateforme(stockage: Donnees, cle: str, plateforme: Plateforme):
    if cle not in plateformes.NOMS:
        raise HTTPException(404, "Plateforme inconnue.")
    plateformes.enregistrer(stockage, cle, plateforme)


@routes.post("/catalogue")
def collecter(requete: Request):
    requete.app.state.collecter()


@routes.put("/themes")
def partager_themes(stockage: Donnees, themes: Annotated[list[Theme], Body(max_length=100)]):
    stockage.ecrire("themes", valeur=[theme.model_dump() for theme in themes])


@routes.put("/ia")
def enregistrer_ia(stockage: Donnees, ia: Ia):
    reglages.enregistrer_ia(stockage, ia)


@routes.post("/ia/essai")
def essayer_ia(requete: Request, stockage: Donnees):
    try:
        requete.app.state.moteur(stockage)([messages("Réponds en JSON.", "Dis bonjour.", {"type": "object"})], {"type": "object"})
    except EchecIa as erreur:
        raise HTTPException(422, f"Échec : {erreur}.") from erreur
    except Exception as erreur:
        raise HTTPException(422, "Échec : adresse injoignable ou réponse inattendue.") from erreur
