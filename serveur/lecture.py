"""Lecture immédiate d'un CV par règles : coordonnées, notions, niveau, langues, passages utiles."""

import re
from functools import cache
from pathlib import Path

from serveur.lieux import chercher, nommer, situer
from serveur.textes import simplifier

NOTIONS = Path(__file__).parent / "reperes" / "notions.txt"
EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
TELEPHONE = re.compile(r"(?:\+\d{2}\s?|\b0)\d(?:[\s.-]?\d{2}){4}\b")
# Icônes d'un CV telles qu'un PDF les rend en texte : un symbole, ou le nom du dessin comme « /map-marker-alt ».
PICTOGRAMMES = re.compile(r"/[a-z]+(?:-[a-z]+)*(?=\s)|[\u2190-\u2bff\ue000-\uf8ff\U0001f300-\U0001faff]")
SOUHAITS = re.compile(r"\b(?:re)?cherch|\bsouhait|\bvoudr|\baimerai|\bmobil|\bidéal", re.I)
LINKEDIN = re.compile(r"(?:www\.)?linkedin\.com/in/[\w%-]+", re.I)
ETUDES = [
    (8, r"\bdoctorat\b|\bph ?d\b"),
    (5, r"\bmaster\b|\bmba\b|ingenieur|\bbac ?5\b|\bm[12]\b|grande ecole|mastere|\bmsc\b"),
    (3, r"licence|bachelor|\bbut\b|\bbac ?3\b"),
    (2, r"\bbts\b|\bdut\b|\bbac ?2\b|prepa"),
]
ANGLAIS = [
    (4, r"c1|c2|bilingue|bilingual|courant|fluent|natif|native|toe[ifc]{2}\D{0,12}9\d\d"),
    (3, r"b2|avance|advanced|professionnel|professional|toe[ifc]{2}\D{0,12}[78]\d\d"),
    (2, r"b1|intermediaire|intermediate"),
    (1, r"a1|a2|scolaire|notions|debutant|basic"),
]


@cache
def notions():
    lignes = (ligne.split("=", 1) for ligne in NOTIONS.read_text(encoding="utf-8").splitlines())
    return {nom: {simplifier(forme) for forme in [nom, *variantes.split(",")]} for nom, variantes in lignes}


def formes(nom):
    return notions()[nom]


@cache
def lexique():
    longues = {nom: sorted((forme for forme in liste if len(forme) > 1), key=len, reverse=True) for nom, liste in notions().items()}
    return {nom: re.compile(rf"(?<!\w)(?:{'|'.join(liste)})(?!\w)") for nom, liste in longues.items()}


def relever(texte):
    simple = simplifier(texte)
    return {nom: nombre for nom, motif in lexique().items() if (nombre := len(motif.findall(simple)))}


def premier(motif, texte):
    trouve = motif.search(texte)
    return trouve[0].strip() if trouve else ""


def niveau(echelle, texte, defaut):
    return next((valeur for valeur, motif in echelle if re.search(motif, texte)), defaut)


def niveau_anglais(texte):
    simple = simplifier(texte)
    autour = " ".join(simple[max(0, lieu.start() - 25) : lieu.end() + 70] for lieu in re.finditer(r"\b(anglais|english|toeic|toefl|ielts)\b", simple))
    return niveau(ANGLAIS, autour, 2 if autour else 1)


def chercher_lieu(texte):
    for ligne in texte.splitlines()[:14]:
        for partie in re.split(r"[|·•,;/]|\s{3,}| - ", PICTOGRAMMES.sub("|", ligne)):
            lieu = partie.strip()
            if 2 < len(lieu) < 40 and lieu[:1].isalnum() and not re.search(r"@|http|\d[\s.]\d\d[\s.]", lieu) and (trouve := situer(lieu)) and trouve["nom"]:
                return nommer(lieu)
    return ""


def relever_souhaits(texte):
    """Phrases où la personne dit ce qu'elle cherche, pour qui n'a pas écrit d'objectif à part."""
    return " ".join(phrase for phrase in re.split(r"(?<=[.!?])\s+|\n", texte) if SOUHAITS.search(phrase))


def zones(lieu, objectif):
    noms = re.findall(r"(?<!chez )\b[A-ZÉÎ][\w'’]+(?:[ -](?:(?:de|du|des|la|le|les|en|sur|sous)[ -])?[A-ZÉÎ][\w'’]+)*", objectif)
    voulues = [chercher("Paris" if "France" in nom else nom) for nom in noms]
    return [commune["point"] for commune in [situer(lieu) if lieu else None, *voulues] if commune and commune["point"]]


def passages(texte):
    morceaux = (
        re.sub(r"\s+", " ", morceau).strip(" •▪-–*·❖➢►✓✔◆○●") for morceau in re.split(r"[•▪❖➢►✓✔◆○●]\s*|\n\s*[*-]\s|\n(?=[A-ZÉÈÀ])|(?<=[.;])\s+", texte)
    )
    return list(dict.fromkeys(morceau[:300] for morceau in morceaux if len(morceau) > 25 and not EMAIL.search(morceau)))[:60]


def lire(texte, objectif=""):
    simple = simplifier(texte)
    lieu = chercher_lieu(texte)
    return {
        "identite": {"nom": "", "lieu": lieu, "telephone": premier(TELEPHONE, texte), "email": premier(EMAIL, texte), "linkedin": premier(LINKEDIN, texte)},
        "notions": relever(f"{texte}\n{objectif}"),
        "etudes": niveau(ETUDES, simple, 3),
        "anglais": niveau_anglais(texte),
        "points": zones(lieu, objectif or relever_souhaits(texte)),
        "passages": passages(texte) or [f"{objectif} {texte}"[:300]],
    }
