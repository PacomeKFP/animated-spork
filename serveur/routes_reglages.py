"""Réglages de l'administrateur : plateformes, rythme des recherches, thèmes partagés et modèle d'IA."""

from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException, Request

from serveur import plateformes, reglages, rythme
from serveur.acces import Donnees, admin
from serveur.demandes import Ia, Plateforme, Rythme, Theme
from serveur.moteur import EchecIa, messages

routes = APIRouter(prefix="/api/admin", dependencies=[Depends(admin)])


@routes.put("/rythme")
def regler_rythme(stockage: Donnees, demande: Rythme):
    stockage.ecrire("rythme", valeur=demande.model_dump())


@routes.post("/actualiser")
def tout_actualiser(requete: Request, stockage: Donnees):
    return rythme.relancer(stockage, requete.app.state.lancer, stockage.lister("personnes"))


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
