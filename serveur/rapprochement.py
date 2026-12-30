"""Lien entre une personne et une offre : même entreprise, près du poste, et un métier qui a un rapport avec l'annonce."""

import hashlib
import re
import time

from serveur.lieux import distance, situer
from serveur.textes import contient, simplifier

DISTANCE = 50
FRAICHEUR = 2 * 365 * 86_400
GENERIQUES = set(simplifier("groupe group france sa sas sarl se snc the et and de du des la le les l d recherche europe international services").split())
VAGUES = set(
    simplifier(
        "stage stagiaire alternance alternant assistant assistante charge chargee projet projets junior emploi poste mission ingenieur consultant "
        "responsable manager directeur directrice france paris"
    ).split()
)
RECRUTE = re.compile(r"recrut|talent|ressources humaines|human resources|relations? [ée]coles|people partner|\b(?:d?rh|rrh|hr|hrbp|campus|staffing)\b", re.I)
CHERCHE = re.compile(r"stage|stagiaire|altern|recrut|recherch|cherch|poste|rejoin|hiring|intern", re.I)
METROPOLE = re.compile(r"^(?:(?:greater|grand|ville de|r[ée]gion de) )?(.+?)(?: metropolitan.*| area| region| et p[ée]riph[ée]rie)?$", re.I)
PAYS_SEUL = {"", "france", "francia", "frankreich", "francia fr"}
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]


class Refus(ValueError):
    pass


def distinguer(nom):
    return [mot for mot in simplifier(nom).split() if mot not in GENERIQUES]


def meme_entreprise(offre, employeur):
    """« Siemens » vaut pour « Siemens Smart Infrastructure » ; un seul mot commun au milieu d'un nom ne suffit pas."""
    vise, vu = distinguer(offre), distinguer(employeur)
    court, long = sorted((vise, vu), key=len)
    return bool(court) and (court == long or (len(court) > 1 and set(court) <= set(long)) or (len(court[0]) > 4 and court == long[:1]))


def nettoyer(lieu):
    commune, *reste = re.sub(r"\s*\([A-Z]{2}\)$", "", lieu).split(" · ")[0].split(",")
    return ", ".join([METROPOLE.match(commune.strip())[1], *map(str.strip, reste)]) if commune.strip() else ""


def eloigner(offre, lieu):
    """Kilomètres entre l'offre et la personne ; rien quand une des deux villes est inconnue."""
    etranger = re.search(r"\((?!FR)[A-Z]{2}\)$", lieu)
    depart, arrivee = situer(offre["lieu"]), None if etranger else situer(nettoyer(lieu))
    if depart and arrivee and depart["point"] and arrivee["point"]:
        return distance(depart["point"], arrivee["point"])
    ville = simplifier(offre["lieu"].split(",")[0])
    return 0 if ville and contient(lieu, ville, exact=True) else None


def prouver(offre, lieu, ecart):
    depart, arrivee, ville = situer(offre["lieu"]) or {}, situer(nettoyer(lieu)) or {}, nettoyer(lieu).split(",")[0]
    if ecart == 0 or (depart.get("nom") and depart.get("nom") == arrivee.get("nom")):
        return f"En poste à {ville}, la ville de l'offre"
    if not depart.get("nom") and depart.get("departement") == arrivee.get("departement"):
        return f"En poste à {ville}, dans le département de l'offre"
    return f"En poste à {ville}, à {ecart} km de l'offre"


def racines(texte):
    return {mot[:5] for mot in simplifier(texte).split() if len(mot) > 3 and mot not in VAGUES}


def classer(offre, poste, titre):
    if RECRUTE.search(f"{poste} {titre}"):
        return "recrutement"
    return "equipe" if racines(poste) & racines(offre["titre"]) else ""


def ficher(nom, role, genre, preuve, lien, **reste):
    nom = re.sub(r"[^\w\s.'’-]", "", nom.split(",")[0]).strip()
    return {"id": hashlib.sha256((lien or nom).encode()).hexdigest()[:12], "nom": nom, "role": role, "genre": genre, "preuve": preuve, "lien": lien} | reste


def placer(offre, profil):
    """Poste actuel dans l'entreprise le plus proche de l'offre, avec sa ville et sa distance."""
    postes = [poste for poste in profil["postes"] if meme_entreprise(offre["entreprise"], poste["entreprise"])]
    if not postes:
        raise Refus(f"{profil['nom']} ne travaille pas aujourd'hui chez {offre['entreprise']}")
    lieux = [poste["lieu"] if simplifier(poste["lieu"]) not in PAYS_SEUL else profil["lieu"] for poste in postes]
    connus = [(eloigner(offre, lieu), rang) for rang, lieu in enumerate(lieux) if eloigner(offre, lieu) is not None]
    if not connus:
        raise Refus(f"la ville de {profil['nom']} est inconnue ou à l'étranger")
    ecart, rang = min(connus)
    return postes[rang], lieux[rang], ecart


def relier(offre, profil, genre=""):
    """Rend le contact avec la preuve de son lien, ou dit pourquoi il est refusé."""
    poste, lieu, ecart = placer(offre, profil)
    if ecart > DISTANCE:
        raise Refus(f"{nettoyer(lieu).split(',')[0]} est à {ecart} km de l'offre")
    genre = genre or classer(offre, poste["titre"], profil["titre"])
    if not genre:
        raise Refus("ce poste n'a pas de rapport avec l'offre")
    role = poste["titre"] if contient(poste["titre"], poste["entreprise"]) else f"{poste['titre']}, {poste['entreprise']}"
    return ficher(profil["nom"], role, genre, prouver(offre, lieu, ecart), profil["lien"])


def relier_publication(offre, publication):
    """La personne a annoncé un recrutement semblable, pour la même entreprise et la même ville."""
    ville, texte = nettoyer(offre["lieu"]).split(",")[0].strip(), publication["texte"]
    recente = publication["date"] > time.strftime("%Y-%m-%d", time.gmtime(time.time() - FRAICHEUR))
    cite = contient(texte, " ".join(distinguer(offre["entreprise"]))) and contient(texte, ville, exact=True)
    if not (recente and cite and CHERCHE.search(texte) and racines(texte) & racines(offre["titre"])) or meme_entreprise(
        offre["entreprise"], publication["nom"]
    ):
        raise Refus("cette publication ne parle pas de l'offre")
    annee, mois, _ = publication["date"].split("-")
    preuve = f"A annoncé un recrutement semblable à {ville} en {MOIS[int(mois) - 1]} {annee}"
    return ficher(publication["nom"], publication["role"], "publication", preuve, publication["lien"], publication=publication["publication"])
