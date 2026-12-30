"""Outils d'un agent sur les CV et le parcours de la personne."""

import copy
import json
import re
import unicodedata
from typing import Annotated, Literal

from mcp.server.mcpserver import Image
from mcp.server.mcpserver.exceptions import ToolError
from pydantic import BaseModel, Field

from serveur import questions, recits, retouches
from serveur.agent.moi import MOI
from serveur.coffre import sceller
from serveur.demandes import Document, Fait
from serveur.principal import confier
from serveur.recits import THEMES
from serveur.textes import NOMBRE

Cv = Annotated[str, Field(description="Identifiant de l'offre, ou vide pour le CV principal dont partent tous les autres")]


class Ajout(BaseModel):
    titre: str = ""
    lieu: str = ""
    dates: str = ""
    lignes: list[str] = []


class Changement(BaseModel):
    ou: str = Field(description="« entete », une rubrique comme « projets », ou un élément comme « projets/projets-1 »")
    champ: Literal["titre", "nom", "disponibilite", "lieu", "dates", "lignes", "visible", "ordre", "ajouter", "retirer"]
    valeur: str | bool | list[str] | Ajout | None = Field(
        None, description="Texte ; liste complète des lignes ; identifiants dans le nouvel ordre ; élément à ajouter ; rien pour retirer"
    )


def compacter(valeur):
    return json.dumps(valeur, ensure_ascii=False, separators=(",", ":"))


def lire_cv(offre: Cv = "") -> str:
    """Texte du CV avec l'identifiant de chaque rubrique et de chaque élément, à reprendre dans modifier_cv. Gras, italique et souligné : <b>, <i>, <u>."""
    return compacter(retouches.montrer(MOI.get().cv(offre)[1]))


def reperer_nombres(moi, avant, apres):
    """Nombres écrits par l'agent que la personne n'a donnés nulle part."""
    connus = " ".join([compacter(retouches.montrer(avant)), *moi.sources()])
    return sorted(set(NOMBRE.findall(compacter(retouches.montrer(apres)))) - set(NOMBRE.findall(connus)))


def modifier_cv(changements: Annotated[list[Changement], Field(min_length=1, max_length=60)], offre: Cv = "") -> str:
    """Retouche un CV. Chaque fait doit venir du CV, du parcours ou de la personne : rien d'inventé, aucun chiffre ajouté. La mise en forme est gardée."""
    moi = MOI.get()
    note, avant, nom = moi.cv(offre)
    apres = copy.deepcopy(avant)
    for changement in changements:
        valeur = changement.valeur.model_dump() if isinstance(changement.valeur, Ajout) else changement.valeur
        try:
            retouches.appliquer(apres, changement.ou, changement.champ, valeur)
        except (ValueError, TypeError) as erreur:
            raise ToolError(f"Rien n'a été modifié. {erreur}") from erreur
    confier(moi.stockage, moi.cle, note, Document.model_validate(apres).model_dump(), f"{nom}, avant ton agent")
    nombres = reperer_nombres(moi, avant, apres)
    alerte = f" Nombres absents du parcours, à faire confirmer par la personne : {', '.join(nombres)}." if nombres else ""
    return f"CV enregistré, {len(changements)} changements.{alerte} Vérifie la page avec voir_cv."


def nommer_fichier(document, nom):
    lettres = unicodedata.normalize("NFD", f"CV {document['entete']['nom']} {nom}").encode("ascii", "ignore").decode()
    return f"{re.sub(r'[^A-Za-z0-9]+', '_', lettres)}.pdf"


def voir_cv(offre: Cv = "") -> list:
    """Le CV tel qu'il sera envoyé : image des pages et lien pour télécharger le PDF, valable une heure. Dure jusqu'à 30 secondes."""
    moi = MOI.get()
    pages = moi.travaux["imprimer"](moi.cv(offre)[1])["pages"]
    alerte = "" if len(pages) == 1 else f"\nIl tient sur {len(pages)} pages : raccourcis-le si une seule est attendue."
    return [f"PDF : {moi.adresse}/cv/{sceller([moi.cle, offre])}{alerte}", *(Image(data=page, format="jpeg") for page in pages[:3])]


def lire_parcours() -> str:
    """Ce que la personne a dit d'elle, pour remplir un formulaire : coordonnées, situation, motivations, préférences, et les questions restées sans réponse."""
    moi = MOI.get()
    faits = [fait for recit in recits.lister(moi.stockage, moi.cle) for fait in recit["faits"]]
    ranges = {nom: [f"{fait['nom']} : {fait['valeur']}" for fait in faits if fait["theme"] == theme] for theme, nom in THEMES.items()}
    bruts = [recit["texte"] for recit in recits.lister(moi.stockage, moi.cle) if not recit["faits"]]
    return compacter(
        {
            "objectif": moi.stockage.lire("personnes", moi.cle, "fiche")["objectif"],
            "cv": retouches.montrer(moi.principal)["entete"] if moi.principal else {},
            "informations": {nom: valeurs for nom, valeurs in ranges.items() if valeurs},
            "recits": bruts,
            "questions_en_attente": [question["question"] for question in questions.lister(moi.stockage, moi.cle)],
        }
    )


def noter_parcours(faits: Annotated[list[Fait], Field(min_length=1, max_length=40)]) -> str:
    """Garde des informations que la personne vient de donner, pour les prochains CV et formulaires. Uniquement ce qu'elle a dit elle-même."""
    moi = MOI.get()
    texte = "\n".join(f"{fait.nom} : {fait.valeur}" for fait in faits)
    recits.ajouter(moi.stockage, moi.cle, texte, "agent", [fait.model_dump() for fait in faits])
    return f"{len(faits)} informations gardées dans « Mon parcours »."
