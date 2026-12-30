"""Routes de l'administrateur."""

import json
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Form, HTTPException, Request, Response

from serveur import formulaires, personnes, plateformes, principal, reglages, rythme
from serveur.acces import Donnees, Existante, admin
from serveur.demandes import Annonce, Document
from serveur.depot import CvDepose

Accord = Annotated[Literal["féminin", "masculin", "neutre"], Form()]
RECIT_MINIMUM = 80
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
        "formulaires": formulaires.compter(stockage),
    }


@routes.get("/formulaires")
def exporter(stockage: Donnees):
    """Une page de candidature par ligne, prête pour l'apprentissage."""
    return Response("\n".join(json.dumps(page, ensure_ascii=False) for page in formulaires.exporter(stockage)), media_type="application/x-ndjson")


@routes.post("/personnes")
def ajouter(
    requete: Request,
    stockage: Donnees,
    cv: CvDepose,
    nom: Annotated[str, Form(max_length=120)] = "",
    recit: Annotated[str, Form(max_length=60_000)] = "",
    objectif: Annotated[str, Form(max_length=3_000)] = "",
    accord: Accord = "neutre",
):
    nom = nom.strip() or (cv["personne"] if cv else "")
    if not nom:
        raise HTTPException(422, "Donne le nom de la personne ou dépose son CV.")
    if recit and len(recit.strip()) < RECIT_MINIMUM:
        raise HTTPException(422, "Raconte un peu plus : quelques phrases sur le parcours et ce qui est recherché.")
    cle = personnes.creer(stockage, nom, objectif, accord, cv, recit.strip())
    if cv or recit:
        requete.app.state.lancer(cle)
    if recit:
        requete.app.state.ranger(cle)
    return cle


@routes.put("/personnes/{cle}/cv")
def installer_cv(stockage: Donnees, cle: Existante, document: Document):
    principal.installer(stockage, cle, document.model_dump())


@routes.post("/personnes/{cle}/actualiser")
def actualiser(requete: Request, stockage: Donnees, cle: Existante):
    if stockage.lire("personnes", cle, "etat")["etape"] == personnes.ACCUEIL:
        raise HTTPException(409, "Cette personne n'a pas encore présenté son parcours.")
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
