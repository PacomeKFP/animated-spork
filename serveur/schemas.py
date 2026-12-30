"""Réponses attendues du modèle d'IA."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field

from serveur.demandes import Fait


def liste(contenu, minimum, maximum):
    return Annotated[list[contenu], Field(min_length=minimum, max_length=maximum)]


class Identite(BaseModel):
    nom: str
    lieu: str
    telephone: str
    email: str
    linkedin: str


class Disponibilite(BaseModel):
    stage: str
    emploi: str


class Experience(BaseModel):
    poste: str
    lieu: str
    dates: str
    lignes: liste(str, 0, 6)


class Etape(BaseModel):
    titre: str
    lieu: str
    dates: str


class Projet(BaseModel):
    titre: str
    lignes: liste(str, 0, 4)


class Competence(BaseModel):
    titre: str
    texte: str


class CvLu(BaseModel):
    identite: Identite
    disponibilite: Disponibilite
    experiences: liste(Experience, 0, 7)
    projets: liste(Projet, 0, 4)
    formation: liste(Etape, 0, 5)
    certifications: liste(str, 0, 8)
    langues: liste(str, 0, 6)
    atouts: str
    competences: liste(Competence, 3, 12)


class Famille(BaseModel):
    nom: str
    profil: str


class Recherche(BaseModel):
    contrats: liste(Literal["stage", "alternance", "emploi"], 1, 3)
    mots: liste(str, 6, 24)
    exclus: liste(str, 0, 6)


class Orientation(BaseModel):
    quete: str
    familles: liste(Famille, 2, 4)
    recherche: Recherche


class Profils(BaseModel):
    profils: liste(str, 1, 12)


class Intitules(BaseModel):
    intitules: liste(str, 1, 15)


class Faits(BaseModel):
    faits: liste(Fait, 0, 40)


class Texte(BaseModel):
    titre_cv: str
    profil: str
    message: str
