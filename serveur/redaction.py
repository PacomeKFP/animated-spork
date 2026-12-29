"""Textes propres à une offre, écrits par le modèle puis contrôlés par le code."""

import json

from serveur.consignes import TEXTE
from serveur.moteur import repondre
from serveur.schemas import Texte
from serveur.textes import fidele, raccourcir, sobre

OFFRE_MAXIMUM = 5_000


def presenter(offre, texte_cv, contenu):
    reperes = {nom: offre.get(nom) for nom in ("titre", "entreprise", "contrat", "lieu", "debut")}
    personne = f"<accord>{contenu.get('accord', 'celui du CV')}</accord>\n<recherche>{contenu['quete']}</recherche>\n<cv>\n{texte_cv[:8000]}\n</cv>"
    return f"{personne}\n<offre>{json.dumps(reperes, ensure_ascii=False)}\n{offre['description'][:OFFRE_MAXIMUM]}\n</offre>"


def phrases_fideles(texte, *references):
    return ". ".join(phrase for phrase in sobre(texte).split(". ") if fidele(phrase, *references))


def saluer(message):
    return message if message.startswith("Bonjour") else f"Bonjour, {message[:1].lower()}{message[1:]}"


def rediger(generer, offres, texte_cv, contenu):
    reponses = repondre(generer, TEXTE, [presenter(offre, texte_cv, contenu) for offre in offres], Texte)
    for offre, reponse in zip(offres, reponses, strict=True):
        if reponse:
            references = (texte_cv, offre["titre"], offre["description"])
            contenu["analyses"][offre["id"][:8]] |= {
                "titre_cv": sobre(reponse.titre_cv),
                "profil": phrases_fideles(reponse.profil, *references),
                "message": raccourcir(saluer(phrases_fideles(reponse.message, *references)), 300),
                "redige": True,
            }
