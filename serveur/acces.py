"""Contrôle des liens : chaque jeton n'ouvre que son espace."""

from typing import Annotated

from fastapi import Depends, Header, HTTPException, Request

from serveur import personnes
from serveur.coffre import est_admin
from serveur.stockage import Stockage


def donnees(requete: Request):
    return requete.app.state.stockage


Donnees = Annotated[Stockage, Depends(donnees)]


def jeton(authorization: Annotated[str, Header()] = ""):
    return authorization.removeprefix("Bearer ")


Jeton = Annotated[str, Depends(jeton)]


def personne(stockage: Donnees, recu: Jeton):
    stockage.actualiser()
    cle = personnes.trouver(stockage, recu)
    if not cle:
        raise HTTPException(401, "Ce lien n'est pas valable. Demande un nouveau lien à la personne qui te l'a envoyé.")
    return cle


def admin(stockage: Donnees, recu: Jeton):
    if not est_admin(recu):
        raise HTTPException(401, "Accès réservé à l'administrateur.")
    stockage.actualiser()


def invite(stockage: Donnees, recu: Jeton):
    if not est_admin(recu):
        personne(stockage, recu)


def existante(cle: str, stockage: Donnees):
    if not stockage.lire("personnes", cle, "fiche"):
        raise HTTPException(404, "Personne introuvable.")
    return cle


Moi = Annotated[str, Depends(personne)]
Existante = Annotated[str, Depends(existante)]
Autorise = Depends(invite)
