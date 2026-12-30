"""Outils d'un agent pendant une candidature : pages rencontrées et questions pour la personne."""

import re
import time
from typing import Annotated, Literal

from pydantic import BaseModel, Field

from serveur import formulaires, questions
from serveur.agent.moi import MOI
from serveur.agent.offres import Identifiant


class Champ(BaseModel):
    libelle: str = Field(max_length=300, description="Libellé affiché")
    genre: Literal["texte", "paragraphe", "nombre", "date", "choix", "cases", "fichier"]
    obligatoire: bool = False
    options: list[str] = Field([], max_length=60)
    source: Literal["cv", "parcours", "offre", "redaction", "personne", "vide"] = Field(description="D'où vient la réponse")
    information: str = Field("", max_length=120, description="Nom de l'information utilisée, par exemple « téléphone ». Jamais sa valeur")


def resumer(page):
    origines = [f"« {champ['libelle']} » : {champ['source']} {champ['information']}".strip() for champ in page["champs"]]
    obstacle = f" Obstacle : {page['obstacle']}." if page["obstacle"] else ""
    return f"{page['titre']}, vue {page['vus']} fois. {' ; '.join(origines)}.{obstacle}"


def noter_page(
    offre: Identifiant,
    adresse: Annotated[str, Field(pattern=r"^https?://", max_length=2_000)],
    titre: Annotated[str, Field(max_length=200)],
    champs: Annotated[list[Champ], Field(max_length=120)],
    gestes: Annotated[list[str], Field(max_length=60, description="Actions dans l'ordre, par exemple « clic : Suivant »")] = [],  # noqa: B006
    obstacle: Annotated[str, Field(max_length=300, description="Ce qui a bloqué, par exemple « CAPTCHA » ou « compte obligatoire »")] = "",
) -> str:
    """Décrit une page de formulaire avant de la remplir, sans aucune réponse ni donnée personnelle. Rend ce que l'on sait déjà des formulaires de ce site."""
    moi = MOI.get()
    court, adresse = moi.offre(offre)["id"][:8], re.split(r"[?#]", adresse)[0]
    page = {"adresse": adresse, "titre": titre, "champs": [champ.model_dump() for champ in champs], "gestes": gestes, "obstacle": obstacle}
    place, connues = formulaires.noter(moi.stockage, page, moi.contenu["nom"])
    journal = moi.stockage.lire("personnes", moi.cle, "candidatures", court, defaut={"pages": []})
    etape = {"site": formulaires.lire_site(adresse), "titre": titre, "obstacle": obstacle, "date": int(time.time() * 1000)}
    moi.stockage.ecrire("personnes", moi.cle, "candidatures", court, valeur={"pages": [*journal["pages"], etape][-40:]})
    if place[1] not in connues:
        moi.travaux["photographier"](*place, adresse)
    return "\n".join(
        [
            "Page notée.",
            *(["Déjà vu sur ce site, d'après d'autres candidatures :", *map(resumer, connues.values())] if connues else ["Première page connue de ce site."]),
        ]
    )


def poser_questions(
    offre: Identifiant, demandes: Annotated[list[Annotated[str, Field(min_length=3, max_length=500)]], Field(min_length=1, max_length=20)]
) -> str:
    """Laisse à la personne les questions du formulaire auxquelles elle seule peut répondre. Ses réponses arrivent ensuite dans lire_parcours."""
    moi = MOI.get()
    choisie = moi.offre(offre)
    for demande in demandes:
        questions.poser(moi.stockage, moi.cle, demande, f"{choisie['titre']}, {choisie['entreprise']}")
    return f"{len(demandes)} questions posées. La personne y répond dans « Mon agent », par écrit ou à voix haute."
