"""Routes ouvertes par un lien personnel."""

from fastapi import APIRouter, HTTPException, Request

from serveur import personnes
from serveur.acces import Autorise, Donnees, Moi
from serveur.consignes import THEME
from serveur.demandes import Image, Note
from serveur.moteur import decrire_image

routes = APIRouter(prefix="/api")


@routes.get("/moi")
def lire(cle: Moi, stockage: Donnees):
    return personnes.espace(stockage, cle)


@routes.put("/moi/notes/{nom}")
def noter(nom: str, note: Note, cle: Moi, stockage: Donnees):
    actuelle = stockage.lire("personnes", cle, "notes", nom, defaut={"date": 0})
    if note.date > actuelle["date"]:
        stockage.ecrire("personnes", cle, "notes", nom, valeur={"json": note.contenu, "date": note.date})


@routes.post("/moi/offres/{identifiant}/texte")
def rediger(identifiant: str, cle: Moi, stockage: Donnees, requete: Request):
    etat = stockage.lire("personnes", cle, "etat")
    if etat["etape"] not in ("pret", "erreur"):
        raise HTTPException(409, "Une préparation est déjà en cours.")
    personnes.attendre(stockage, cle, "textes", "Textes adaptés à cette offre")
    requete.app.state.rediger(cle, identifiant)


@routes.post("/themes/image", dependencies=[Autorise])
def lire_theme(demande: Image, stockage: Donnees, requete: Request):
    return decrire_image(requete.app.state.moteur(stockage), THEME, demande.image, demande.choix)
