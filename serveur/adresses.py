"""Adresses données par une annonce, et adresse probable d'une personne de la même entreprise."""

import re

from serveur.lecture import EMAIL
from serveur.rapprochement import ficher
from serveur.textes import simplifier

SPECIALES = re.compile(r"handicap|accessib|fraude?|usurp|abus|rgpd|gdpr|privacy|\bdpo\b|no-?reply|données personnelles|alerte", re.I)
SERVICES = re.compile(r"recrut|contact|candidat|job|carri|career|info|stage|rh|hr|accueil|talent", re.I)
PERSONNELLES = re.compile(r"@(gmail|outlook|hotmail|yahoo|orange|free|laposte|wanadoo|sfr)\.", re.I)


def nommer(adresse, entreprise):
    local = adresse.split("@")[0]
    morceaux = re.split(r"[._-]", local)
    personne = len(morceaux) == 2 and all(len(morceau) > 1 and morceau.isalpha() for morceau in morceaux) and not SERVICES.search(local)
    return " ".join(morceau.capitalize() for morceau in morceaux) if personne else f"Recrutement {entreprise}"


def citer(offre):
    """Contacts de l'annonce, sauf les adresses réservées au handicap, aux fraudes ou aux données personnelles."""
    texte = offre["description"]
    for trouvee in EMAIL.finditer(texte):
        adresse = trouvee[0]
        if not SPECIALES.search(texte[max(0, trouvee.start() - 160) : trouvee.end()]):
            fiche = ficher(nommer(adresse, offre["entreprise"]), offre["entreprise"], "annonce", "Adresse donnée dans l'annonce", "")
            yield fiche | {"id": simplifier(adresse).replace(" ", "-"), "courriel": adresse}


def supposer(offre, nom):
    """Prénom.nom sur le domaine de l'entreprise, quand l'annonce montre ce domaine."""
    domaine = next((adresse.split("@")[1] for adresse in EMAIL.findall(offre["description"]) if not PERSONNELLES.search(adresse)), "")
    mots = simplifier(nom).split()
    return {"courriel": f"{mots[0]}.{mots[1]}@{domaine}", "suppose": True} if domaine and len(mots) == 2 and len(mots[1]) > 2 else {}
