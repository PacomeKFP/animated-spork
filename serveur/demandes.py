"""Données acceptées par le serveur."""

from typing import Annotated, Literal

from pydantic import BaseModel, Field, JsonValue

Style = Annotated[dict[str, JsonValue], Field(max_length=60)]


class Note(BaseModel):
    contenu: str = Field(alias="json", max_length=6_000_000)
    date: int


class Plateforme(BaseModel):
    active: bool = True
    identifiant: str = Field("", max_length=400)
    secret: str = Field("", max_length=400)


class Theme(BaseModel):
    cle: str = Field(pattern=r"^[\w-]{1,60}$")
    nom: str = Field(min_length=1, max_length=60)
    genre: str = Field(max_length=40)
    style: Style


Apercu = Annotated[str, Field(pattern=r"^data:image/(jpeg|png);base64,", max_length=3_000_000)]
Choix = Annotated[dict[str, list[str]], Field(max_length=16)]


class Image(BaseModel):
    image: Apercu
    choix: Choix


Court = Annotated[str, Field(max_length=2_000)]
Long = Annotated[str, Field(max_length=6_000)]


class Etape(BaseModel, extra="allow"):
    id: str = Field(pattern=r"^[\w-]{1,80}$")
    titre: Court = ""
    lieu: Court = ""
    dates: Court = ""
    lignes: list[Long] = Field([], max_length=60)


class Section(BaseModel, extra="allow"):
    id: str = Field(pattern=r"^[\w-]{1,80}$")
    titre: Court = ""
    forme: Literal["texte", "liste", "notions", "parcours"]
    place: Literal["corps", "cote", "large", "libre"]
    visible: bool = True
    elements: list[Etape] = Field(max_length=60)


class Entete(BaseModel, extra="allow"):
    titre: Court = ""
    nom: Court = ""
    disponibilite: Court = ""
    coordonnees: list[Court] = Field([], max_length=30)
    photo: str = Field("", max_length=4_000_000)


class Document(BaseModel, extra="allow"):
    """Un CV tel que l'éditeur l'écrit."""

    entete: Entete
    sections: list[Section] = Field(max_length=40)
    style: Style


class Recit(BaseModel):
    texte: str = Field(min_length=1, max_length=60_000)
    origine: Literal["ecrit", "dicte"] = "ecrit"


class Fait(BaseModel):
    theme: Literal["identite", "situation", "recherche", "motivations", "experience", "formation", "competences", "langues", "preferences", "autre"]
    nom: str = Field(min_length=1, max_length=80)
    valeur: str = Field(min_length=1, max_length=1_000)


class Reponse(BaseModel):
    reponse: str = Field(min_length=1, max_length=1_000)


class Ia(BaseModel):
    moteur: Literal["interne", "api"]
    adresse: str = ""
    modele: str = ""
    cle: str = ""
    maximum: int = Field(80, ge=10, le=200)


class Rythme(BaseModel):
    rythme: Literal["jamais", "quotidien", "triple", "hebdomadaire"]


class Annonce(BaseModel):
    titre: str = Field(min_length=3, max_length=200)
    entreprise: str = Field(min_length=1, max_length=120)
    lieu: str = Field("", max_length=120)
    contrat: str = Field("Stage", max_length=60)
    url: str = Field(pattern=r"^https?://", max_length=600)
    description: str = Field(min_length=200, max_length=40_000)
