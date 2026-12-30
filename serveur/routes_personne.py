"""Routes ouvertes par un lien personnel."""

import time
from math import ceil
from typing import Annotated

from fastapi import APIRouter, Form, HTTPException, Request, UploadFile

from serveur import cles, personnes, questions, recits, rythme
from serveur.acces import Autorise, Donnees, Moi
from serveur.consignes import THEME
from serveur.demandes import Fait, Image, Note, Recit, Reponse
from serveur.depot import CvDepose
from serveur.moteur import decrire_image

SON_MAXIMUM = 6_000_000
routes = APIRouter(prefix="/api")


@routes.get("/moi")
def lire(cle: Moi, stockage: Donnees, requete: Request):
    return personnes.espace(stockage, cle) | {"adresse_agent": f"{requete.app.state.agent}/mcp"}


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


@routes.post("/moi/depart")
def repartir(cv: CvDepose, cle: Moi, stockage: Donnees, requete: Request, objectif: Annotated[str, Form(max_length=3_000)] = ""):
    """Nouveau CV, nouvelle recherche ou les deux : les offres repartent de là."""
    objectif = objectif.strip()
    if not cv and not objectif and not recits.lister(stockage, cle):
        raise HTTPException(422, "Dis ce que tu cherches ou dépose un CV.")
    if not rythme.disponible(stockage, cle):
        raise HTTPException(409, "Une recherche est déjà en cours, réessaie quand elle sera finie.")
    if not personnes.viser(stockage, cle, objectif):
        raise HTTPException(429, "Tu as déjà relancé plusieurs recherches aujourd'hui, reprends demain.")
    if cv:
        personnes.remplacer_cv(stockage, cle, cv)
    personnes.attendre(stockage, cle)
    requete.app.state.lancer(cle)
    requete.app.state.ranger(cle)


@routes.post("/moi/recits")
def raconter(recit: Recit, cle: Moi, stockage: Donnees, requete: Request):
    identifiant = recits.ajouter(stockage, cle, recit.texte, recit.origine)
    requete.app.state.ranger(cle)
    return identifiant


@routes.put("/moi/recits/{identifiant}")
def corriger(identifiant: str, faits: list[Fait], cle: Moi, stockage: Donnees):
    if not (recit := recits.lire(stockage, cle, identifiant)):
        raise HTTPException(404, "Ce récit n'existe plus.")
    recits.ecrire(stockage, cle, identifiant, recit | {"etape": "pret", "faits": [fait.model_dump() for fait in faits]})


@routes.delete("/moi/recits/{identifiant}")
def oublier(identifiant: str, cle: Moi, stockage: Donnees):
    stockage.supprimer("personnes", cle, "recits", identifiant)


@routes.post("/moi/agent")
def brancher(cle: Moi, stockage: Donnees):
    return cles.creer(stockage, cle)


@routes.delete("/moi/agent")
def debrancher(cle: Moi, stockage: Donnees):
    cles.retirer(stockage, cle)


@routes.put("/moi/questions/{identifiant}")
def repondre(identifiant: str, reponse: Reponse, cle: Moi, stockage: Donnees):
    if not questions.repondre(stockage, cle, identifiant, reponse.reponse.strip()):
        raise HTTPException(404, "Cette question n'existe plus.")


@routes.delete("/moi/questions/{identifiant}")
def ignorer(identifiant: str, cle: Moi, stockage: Donnees):
    questions.oublier(stockage, cle, identifiant)


@routes.post("/dictee", dependencies=[Autorise])
def dicter(son: UploadFile, requete: Request):
    octets = son.file.read(SON_MAXIMUM + 1)
    if len(octets) > SON_MAXIMUM:
        raise HTTPException(413, "Enregistrement trop long.")
    return requete.app.state.transcrire(octets)


@routes.post("/themes/image", dependencies=[Autorise])
def lire_theme(demande: Image, stockage: Donnees, requete: Request):
    return decrire_image(requete.app.state.moteur(stockage), THEME, demande.image, demande.choix)
