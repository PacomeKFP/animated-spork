"""Routes ouvertes par un lien personnel."""

import time
from math import ceil

from fastapi import APIRouter, HTTPException, Request

from serveur import personnes, rythme
from serveur.acces import Autorise, Donnees, Moi
from serveur.consignes import THEME
from serveur.demandes import Image, Note
from serveur.moteur import decrire_image
from serveur.taches import commencer

routes = APIRouter(prefix="/api")


@routes.get("/moi")
def lire(cle: Moi, stockage: Donnees):
    return personnes.espace(stockage, cle)


@routes.put("/moi/notes/{nom}")
def noter(nom: str, note: Note, cle: Moi, stockage: Donnees):
    actuelle = stockage.lire("personnes", cle, "notes", nom, defaut={"date": 0})
    if note.date > actuelle["date"]:
        stockage.ecrire("personnes", cle, "notes", nom, valeur={"json": note.contenu, "date": note.date})


@routes.get("/moi/etat")
def lire_etat(cle: Moi, stockage: Donnees):
    return personnes.pouls(stockage, cle)


@routes.post("/moi/actualiser")
def actualiser(cle: Moi, stockage: Donnees, requete: Request):
    if not rythme.libre(stockage, cle):
        raise HTTPException(409, "Une recherche est déjà en cours.")
    if (reprise := rythme.reprise(stockage, cle)) > time.time():
        raise HTTPException(429, f"Recherche récente : la prochaine sera possible dans {ceil((reprise - time.time()) / 3600)} h.")
    rythme.relancer(stockage, requete.app.state.lancer, [cle])


@routes.post("/moi/offres/{identifiant}/texte")
def rediger(identifiant: str, cle: Moi, stockage: Donnees, requete: Request):
    contenu = stockage.lire("personnes", cle, "contenu", defaut={"offres": []})
    if not any(offre["id"] == identifiant for offre in contenu["offres"]):
        raise HTTPException(404, "Offre introuvable.")
    if commencer(stockage, cle, identifiant[:8]):
        requete.app.state.rediger(cle, identifiant)


@routes.post("/themes/image", dependencies=[Autorise])
def lire_theme(demande: Image, stockage: Donnees, requete: Request):
    return decrire_image(requete.app.state.moteur(stockage), THEME, demande.image, demande.choix)
