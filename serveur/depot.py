"""Dépôt d'un CV : le fichier, son texte et, pour un PDF, le document qui le reproduit trait pour trait."""

import base64
from typing import Annotated

from fastapi import Depends, Form, HTTPException, UploadFile
from pydantic import ValidationError

from serveur.demandes import Document
from serveur.documents import epurer
from serveur.textes import lire_cv

POIDS_MAXIMUM = 10_000_000


def nommer(fichier, document):
    """Nom écrit en tête du CV, sinon celui du fichier."""
    return ((document and epurer(document["entete"]["nom"])) or fichier.rsplit(".", 1)[0])[:120]


def recevoir_cv(fichier: UploadFile | None = None, document: Annotated[str, Form(max_length=6_000_000)] = ""):
    if not fichier:
        return None
    octets, nom = fichier.file.read(POIDS_MAXIMUM + 1), fichier.filename or "cv"
    if len(octets) > POIDS_MAXIMUM:
        raise HTTPException(413, "Fichier trop lourd : 10 Mo maximum.")
    try:
        reproduit = Document.model_validate_json(document).model_dump() if document else None
        lu = {"nom": nom, "personne": nommer(nom, reproduit), "texte": lire_cv(nom, octets)}
        return lu | {"octets": base64.b64encode(octets).decode(), "document": reproduit}
    except ValidationError as erreur:
        raise HTTPException(422, "La mise en page de ce CV n'a pas pu être reprise.") from erreur
    except ValueError as erreur:
        raise HTTPException(422, str(erreur)) from erreur
    except Exception as erreur:
        raise HTTPException(422, "Ce fichier est illisible.") from erreur


CvDepose = Annotated[dict | None, Depends(recevoir_cv)]
