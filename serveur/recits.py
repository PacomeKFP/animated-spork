"""« Mon parcours » : ce que la personne raconte, gardé tel quel, puis rangé en informations courtes."""

import re
import secrets
import time

from serveur.consignes import RECIT
from serveur.moteur import EchecIa, repondre
from serveur.schemas import Faits
from serveur.textes import fidele, sobre

MORCEAU = 6_000
THEMES = {
    "identite": "Identité et coordonnées",
    "situation": "Situation et disponibilité",
    "recherche": "Ce que je cherche",
    "motivations": "Motivations",
    "experience": "Expériences et projets",
    "formation": "Études",
    "competences": "Compétences et outils",
    "langues": "Langues",
    "preferences": "À mettre en avant ou à taire",
    "autre": "Autres informations",
}


def ecrire(stockage, cle, identifiant, recit):
    stockage.ecrire("personnes", cle, "recits", identifiant, valeur=recit)


def lire(stockage, cle, identifiant):
    return stockage.lire("personnes", cle, "recits", identifiant)


def ajouter(stockage, cle, texte, origine="ecrit", faits=None):
    """Sans informations déjà rangées, le modèle s'en charge juste après."""
    identifiant, instant = secrets.token_hex(5), int(time.time() * 1000)
    etape = "lecture" if faits is None else "pret"
    ecrire(stockage, cle, identifiant, {"texte": texte, "origine": origine, "date": instant, "etape": etape, "faits": faits or []})
    return identifiant


def lister(stockage, cle):
    lus = [(identifiant, lire(stockage, cle, identifiant)) for identifiant in stockage.lister("personnes", cle, "recits")]
    return sorted(({"id": identifiant} | recit for identifiant, recit in lus if recit), key=lambda recit: recit["date"])


def rassembler(stockage, cle):
    """Informations rangées, une par ligne ; à défaut, le récit lui-même."""
    lignes = []
    for recit in lister(stockage, cle):
        lignes += [f"{fait['nom']} : {fait['valeur']}" for fait in recit["faits"]] or [recit["texte"]]
    return [ligne for ligne in dict.fromkeys(lignes) if ligne]


def decouper(texte):
    """Morceaux de quelques milliers de caractères, coupés entre deux phrases."""
    morceaux = [""]
    for phrase in re.split(r"(?<=[.!?\n])\s+", texte):
        if len(morceaux[-1]) + len(phrase) > MORCEAU and morceaux[-1]:
            morceaux.append("")
        morceaux[-1] += f"{phrase} "
    return [morceau.strip() for morceau in morceaux if morceau.strip()]


def extraire(generer, texte):
    """Informations lues par le modèle, sans celles dont un chiffre ne vient pas du récit."""
    reponses = repondre(generer, RECIT, [f"<recit>\n{morceau}\n</recit>" for morceau in decouper(texte)], Faits)
    faits = [{"theme": fait.theme, "nom": sobre(fait.nom), "valeur": sobre(fait.valeur)} for reponse in reponses if reponse for fait in reponse.faits]
    return [fait for fait in faits if fait["valeur"] and fidele(fait["valeur"], texte)]


def ranger(stockage, cle, generer):
    """Range les récits qui attendent encore."""
    stockage.actualiser()
    for recit in [recit for recit in lister(stockage, cle) if recit["etape"] == "lecture"]:
        try:
            faits = extraire(generer, recit["texte"])
        except EchecIa:
            faits = []
        stockage.actualiser()
        if actuel := lire(stockage, cle, recit["id"]):
            ecrire(stockage, cle, recit["id"], actuel | {"etape": "pret" if faits else "echec", "faits": faits})
