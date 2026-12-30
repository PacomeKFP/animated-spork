"""Lecture et retouche d'un CV par un agent : des textes simples, dans la mise en forme d'origine."""

import re
import secrets

from serveur.documents import NUE, VIERGE, epurer

SIMPLES = "biu"
BALISE = re.compile(r"(</?[abceikmnpsu](?: [^<>]*)?>)")
INVISIBLES = re.compile(r"</?[acekmnps](?: [^<>]*)?>|\u00ad")
TEXTES = ("titre", "lieu", "dates")


def simplifier(ligne):
    """Texte avec son gras, son italique et son souligné seulement."""
    return INVISIBLES.sub("", ligne).removeprefix(NUE).replace("\u2028", " ").strip()


def marques_communes(ligne):
    """Marques qui couvrent toute la ligne, espacement et style de mots mis à part."""
    ouvertes, communes = [], None
    for morceau in BALISE.split(ligne):
        if morceau.startswith("</") and BALISE.fullmatch(morceau):
            ouvertes = [marque for marque in ouvertes if marque[1] != morceau[2]]
        elif BALISE.fullmatch(morceau):
            ouvertes = [*ouvertes, morceau]
        elif epurer(morceau):
            communes = [marque for marque in (ouvertes if communes is None else communes) if marque in ouvertes]
    return [marque for marque in communes or [] if marque[1] not in f"{SIMPLES}ma"]


def habiller(ancienne, nouvelle):
    """La nouvelle ligne garde la puce, la couleur, la taille et la police de celle qu'elle remplace."""
    if nouvelle.strip() in (simplifier(ancienne), epurer(ancienne)):
        return ancienne
    marques = marques_communes(ancienne)
    fin = "".join(f"</{marque[1]}>" for marque in reversed(marques))
    return f"{NUE if ancienne.startswith(NUE) else ''}{''.join(marques)}{nouvelle.strip()}{fin}"


def habiller_lignes(anciennes, nouvelles):
    restantes = {simplifier(ligne): ligne for ligne in anciennes}
    modeles = [*anciennes, *[anciennes[-1] if anciennes else ""] * len(nouvelles)]
    return [restantes.get(nouvelle.strip()) or habiller(modele, nouvelle) for modele, nouvelle in zip(modeles, nouvelles, strict=False)]


def montrer(document):
    """CV en texte, avec l'identifiant de chaque rubrique et de chaque élément."""
    entete = document["entete"]

    def montrer_element(element):
        remplis = {nom: simplifier(element[nom]) for nom in TEXTES if element[nom]}
        return {"id": element["id"]} | remplis | {"lignes": [simplifier(ligne) for ligne in element["lignes"]]}

    return {
        "entete": {nom: simplifier(entete[nom]) for nom in ("nom", "titre", "disponibilite")}
        | {"coordonnees": [epurer(ligne) for ligne in entete["coordonnees"] if epurer(ligne)]},
        "rubriques": [
            {"id": section["id"], "titre": simplifier(section["titre"]), "visible": section["visible"]}
            | {"elements": [montrer_element(element) for element in section["elements"]]}
            for section in document["sections"]
        ],
    }


def trouver(liste, identifiant, nature):
    trouve = next((entree for entree in liste if entree["id"] == identifiant), None)
    if not trouve:
        raise ValueError(f"{nature} « {identifiant} » introuvable. Identifiants possibles : {', '.join(entree['id'] for entree in liste)}.")
    return trouve


def ordonner(liste, ordre):
    premiers = [trouver(liste, identifiant, "Élément") for identifiant in ordre]
    return [*premiers, *(entree for entree in liste if entree not in premiers)]


def ecrire(cible, champ, valeur):
    if champ not in cible or champ in ("id", "elements"):
        raise ValueError(f"Le champ « {champ} » n'existe pas ici.")
    if isinstance(cible[champ], list) != isinstance(valeur, list) or isinstance(cible[champ], bool) != isinstance(valeur, bool):
        raise ValueError(f"Le champ « {champ} » attend {'une liste de lignes' if isinstance(cible[champ], list) else 'une seule valeur'}.")
    if isinstance(valeur, bool):
        cible[champ] = valeur
    else:
        cible[champ] = habiller_lignes(cible[champ], valeur) if isinstance(valeur, list) else habiller(cible[champ], valeur)


def appliquer(document, ou, champ, valeur):
    """Un changement, à l'endroit « entete », « rubrique » ou « rubrique/element »."""
    if ou == "entete":
        return ecrire(document["entete"], champ, valeur)
    rubrique, _, identifiant = ou.partition("/")
    section = trouver(document["sections"], rubrique, "Rubrique")
    if champ == "ordre":
        section["elements"] = ordonner(section["elements"], valeur)
    elif champ == "ajouter":
        section["elements"].append(VIERGE | valeur | {"id": f"{rubrique}-{secrets.token_hex(3)}"})
    elif champ == "retirer":
        section["elements"].remove(trouver(section["elements"], identifiant, "Élément"))
    else:
        ecrire(trouver(section["elements"], identifiant, "Élément") if identifiant else section, champ, valeur)
    return None
