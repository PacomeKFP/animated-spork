"""Profils et publications publics rendus par la recherche web : qui, à quel poste, dans quelle entreprise et quelle ville."""

import re

LIEN = re.compile(r"\[([^\]]+)\]\([^)]*\)")
PAYS = re.compile(r"\(([A-Z]{2})\)$")
CHAMP = re.compile(r"^(Title|URL|Published): (.*)$", re.M)
EN_TETE = re.compile(r"\b(?:chez|at|@) (.+)$")
LONGUEUR = 700


def decouper(texte):
    """Chaque résultat commence par « Title: »."""
    for bloc in re.split(r"\n(?=Title: )", "\n" + texte.strip()):
        tete, _, corps = bloc.partition("\nHighlights:")
        champs = dict(CHAMP.findall(tete))
        lignes = [ligne.strip() for ligne in corps.splitlines() if ligne.strip()]
        if champs.get("URL") and lignes:
            yield champs, lignes


def lire_postes(lignes):
    """Postes occupés aujourd'hui, sous les deux formes rencontrées : « poste - entreprise », ou l'entreprise puis ses postes."""
    postes, entreprise = [], ""
    for rang, ligne in enumerate(lignes):
        if ligne == "...":
            entreprise = ""
        if not ligne.startswith("###"):
            continue
        nommee = LIEN.search(ligne)
        entreprise = nommee[1] if nommee else entreprise
        titre = LIEN.sub("", ligne.replace("(Current)", "")).strip("# -")
        if "(Current)" in ligne and titre:
            lieu = re.search(r" in (.+)$", "".join(lignes[rang + 1 : rang + 2]))
            postes.append({"titre": titre, "entreprise": entreprise, "lieu": lieu[1] if lieu else ""})
    return postes


def lire_profil(champs, lignes):
    lieu = next((ligne for ligne in lignes[1:6] if PAYS.search(ligne)), "")
    titre = lignes[1] if len(lignes) > 1 and lignes[1] != lieu else ""
    employeur = EN_TETE.search(titre)
    postes = lire_postes(lignes) or ([{"titre": titre, "entreprise": employeur[1], "lieu": ""}] if employeur else [])
    return {"nom": lignes[0].strip("# "), "titre": titre, "lieu": lieu, "postes": postes, "lien": champs["URL"]}


def lire_publication(champs, lignes):
    """Auteur d'une publication : son nom ferme le titre, son poste suit son nom dans le texte."""
    texte, nom = " ".join(lignes), champs.get("Title", "").rpartition(" | ")[2]
    role = re.search(rf"\*\*{re.escape(nom)}\*\*: (.+?)(?: for \d| with \d|\.? ---|$)", texte)
    pseudo = champs["URL"].partition("/posts/")[2].partition("_")[0]
    auteur = {"nom": nom, "role": role[1][:160] if role else "", "lien": f"https://www.linkedin.com/in/{pseudo}"}
    return auteur | {"publication": champs["URL"], "date": champs.get("Published", "")[:10], "texte": texte[:LONGUEUR]}


def lire_resultats(texte):
    profils, publications = [], []
    for champs, lignes in decouper(texte):
        if "linkedin.com/in/" in champs["URL"]:
            profils.append(lire_profil(champs, lignes))
        elif "linkedin.com/posts/" in champs["URL"] and " | " in champs.get("Title", ""):
            publications.append(lire_publication(champs, lignes))
    return {"profils": profils, "publications": publications}
