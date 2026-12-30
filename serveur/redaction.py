"""Textes propres à une offre, écrits par le modèle puis contrôlés par le code."""

import json

from serveur.consignes import TEXTE
from serveur.documents import lister_textes
from serveur.intitules import est_propre
from serveur.moteur import repondre
from serveur.schemas import Texte
from serveur.textes import fidele, raccourcir, sobre

OFFRE_MAXIMUM = 5_000


def presenter(offre, texte_cv, contenu):
    reperes = {nom: offre.get(nom) for nom in ("titre", "entreprise", "contrat", "lieu", "debut")}
    personne = f"<accord>{contenu.get('accord', 'celui du CV')}</accord>\n<recherche>{contenu['quete']}</recherche>\n<cv>\n{texte_cv[:12000]}\n</cv>"
    return f"{personne}\n<offre>{json.dumps(reperes, ensure_ascii=False)}\n{offre['description'][:OFFRE_MAXIMUM]}\n</offre>"


def phrases_fideles(texte, *references):
    return ". ".join(phrase for phrase in sobre(texte).split(". ") if fidele(phrase, *references))


def saluer(message):
    return message if message.startswith("Bonjour") else f"Bonjour, {message[:1].lower()}{message[1:]}"


def controler(offre, reponse, texte_cv):
    references = (texte_cv, offre["titre"], offre["description"])
    textes = {
        "profil": phrases_fideles(reponse.profil, *references),
        "message": raccourcir(saluer(phrases_fideles(reponse.message, *references)), 300),
        "redige": True,
    }
    intitule = sobre(reponse.titre_cv).strip(" .")
    return textes | ({"titre_cv": intitule, "intitule": True} if est_propre(intitule, offre["titre"]) else {})


def mesurer_profil(principal):
    """Le profil adapté garde la longueur de celui du CV, pour que la mise en page ne bouge pas."""
    profil = next((lister_textes(section) for section in principal["sections"] if section["id"] == "profil"), [])
    mots = len(" ".join(profil).split()) if principal.get("propre") else 0
    return f"{max(25, mots - 8)} à {mots + 4}" if mots > 20 else "45 à 75"


def rediger(generer, offres, texte_cv, contenu, principal):
    consigne = TEXTE.replace("{longueur}", mesurer_profil(principal))
    reponses = repondre(generer, consigne, [presenter(offre, texte_cv, contenu) for offre in offres], Texte)
    return {offre["id"][:8]: controler(offre, reponse, texte_cv) for offre, reponse in zip(offres, reponses, strict=True) if reponse}
