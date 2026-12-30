"""Mise en forme du CV : le modèle recopie et résume une fois, le code assortit ensuite chaque offre."""

from concurrent.futures import ThreadPoolExecutor

from serveur.annonces import CONTRATS
from serveur.consignes import LECTURE, ORAL, ORIENTATION, PROFILS
from serveur.lieux import nommer
from serveur.moteur import repondre_un
from serveur.schemas import CvLu, Orientation, Profils
from serveur.textes import contient, simplifier, sobre

CV_MAXIMUM = 12_000


def cle(titre):
    return simplifier(titre).replace(" ", "-")[:60]


def contrats_vises(texte, objectif):
    source = objectif if any(contient(objectif, mot, exact=True) for mots in CONTRATS.values() for mot in [*mots, "cdi", "emploi", "cdd"]) else texte[:700]
    trouves = [nom for nom, mots in CONTRATS.items() if any(contient(source, mot, exact=True) for mot in mots)]
    return trouves + (["emploi"] if not trouves or any(contient(source, mot, exact=True) for mot in ("cdi", "cdd", "emploi")) else [])


def ebaucher(fiche, lu, texte, mots):
    recherche = {"contrats": contrats_vises(texte, fiche["objectif"]), "mots": mots, "exclus": []}
    communs = {"quete": fiche["objectif"][:70], "recherche": recherche, "cv": None, "offres": [], "analyses": {}}
    return {"nom": fiche["nom"], "accord": fiche["accord"], "identite": lu["identite"]} | communs


def nommer_familles(familles):
    return {cle(famille.nom): {"nom": famille.nom, "profil": sobre(famille.profil)} for famille in familles}


def composer_cv(recu, nom, familles, lu, texte):
    calculee = {nom: valeur for nom, valeur in lu["identite"].items() if valeur}
    identite = recu.identite.model_dump() | calculee
    return recu.model_dump(include={"disponibilite", "projets", "formation", "certifications", "langues"}) | {
        "identite": identite | {"nom": nom, "lieu": nommer(identite["lieu"])},
        "atouts": ", ".join(atout.strip() for atout in recu.atouts.split(",") if contient(texte, atout)),
        "experiences": [experience.model_dump() | {"lignes": [sobre(ligne) for ligne in experience.lignes]} for experience in recu.experiences],
        "competences": {cle(competence.titre): competence.model_dump() for competence in recu.competences},
        "familles": nommer_familles(familles),
    }


def presenter(texte, fiche):
    return f"<accord>{fiche['accord']}</accord>\n<objectif>{fiche['objectif'] or 'non précisé'}</objectif>\n<cv>\n{texte[:CV_MAXIMUM]}\n</cv>"


def constituer(generer, texte, fiche, lu):
    source = presenter(texte, fiche)
    with ThreadPoolExecutor(2) as equipe:
        lecture = equipe.submit(repondre_un, generer, LECTURE + (ORAL if fiche["sans_cv"] else ""), source, CvLu)
        orientation = equipe.submit(repondre_un, generer, ORIENTATION, source, Orientation).result()
        recu = lecture.result()
    nom = fiche["nom"] if fiche["sans_cv"] else recu.identite.nom or fiche["nom"]
    return {
        "nom": nom,
        "quete": orientation.quete,
        "recherche": orientation.recherche.model_dump(),
        "cv": composer_cv(recu, nom, orientation.familles, lu, texte),
    }


def reorienter(generer, texte, fiche, cv):
    """Nouvelle recherche avec le même parcours : seuls les métiers visés et les mots cherchés changent."""
    orientation = repondre_un(generer, ORIENTATION, presenter(texte, fiche), Orientation)
    return {"quete": orientation.quete, "recherche": orientation.recherche.model_dump(), "cv": cv | {"familles": nommer_familles(orientation.familles)}}


def completer_profils(generer, contenu, texte):
    familles = [famille for famille in contenu["cv"]["familles"].values() if not famille.get("profil")]
    if familles:
        metiers = ", ".join(famille["nom"] for famille in familles)
        demande = f"<accord>{contenu.get('accord', 'celui du CV')}</accord>\n<metiers>{metiers}</metiers>\n<cv>\n{texte[:CV_MAXIMUM]}\n</cv>"
        for famille, profil in zip(familles, repondre_un(generer, PROFILS, demande, Profils).profils, strict=False):
            famille["profil"] = sobre(profil)
