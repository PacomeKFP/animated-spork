"""Mise en forme du CV : le modèle recopie et résume une fois, le code assortit ensuite chaque offre."""

from concurrent.futures import ThreadPoolExecutor

from serveur.annonces import CONTRATS
from serveur.consignes import LECTURE, ORIENTATION, PROFILS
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
    communs = {"quete": fiche["objectif"][:70], "points": [], "recherche": recherche, "cv": None, "offres": [], "analyses": {}, "contacts": {}}
    return {"nom": fiche["nom"], "accord": fiche["accord"], "identite": lu["identite"]} | communs


def composer_cv(recu, orientation, lu, texte):
    lignes = {f"e{rang}": [sobre(ligne) for ligne in experience.lignes] for rang, experience in enumerate(recu.experiences)}
    commune = {"experiences": lignes, "projets": [projet.model_dump() for projet in recu.projets], "competences": []}
    calculee = {nom: valeur for nom, valeur in lu["identite"].items() if valeur}
    identite = recu.identite.model_dump() | calculee
    return recu.model_dump(include={"disponibilite", "formation", "certifications", "langues"}) | {
        "identite": identite | {"lieu": nommer(identite["lieu"])},
        "atouts": ", ".join(atout.strip() for atout in recu.atouts.split(",") if contient(texte, atout)),
        "experiences": [experience.model_dump(exclude={"lignes"}) | {"cle": f"e{rang}"} for rang, experience in enumerate(recu.experiences)],
        "competences": {cle(competence.titre): competence.model_dump() for competence in recu.competences},
        "familles": {cle(famille.nom): commune | {"nom": famille.nom, "profil": sobre(famille.profil)} for famille in orientation.familles},
    }


def constituer(generer, texte, fiche, lu):
    source = f"<accord>{fiche['accord']}</accord>\n<objectif>{fiche['objectif'] or 'non précisé'}</objectif>\n<cv>\n{texte[:CV_MAXIMUM]}\n</cv>"
    with ThreadPoolExecutor(2) as equipe:
        lecture = equipe.submit(repondre_un, generer, LECTURE, source, CvLu)
        orientation = equipe.submit(repondre_un, generer, ORIENTATION, source, Orientation).result()
        recu = lecture.result()
    return {
        "nom": recu.identite.nom or fiche["nom"],
        "quete": orientation.quete,
        "points": [point.model_dump() for point in orientation.points],
        "recherche": orientation.recherche.model_dump(),
        "cv": composer_cv(recu, orientation, lu, texte),
    }


def completer_profils(generer, contenu, texte):
    familles = [famille for famille in contenu["cv"]["familles"].values() if not famille.get("profil")]
    if familles:
        metiers = ", ".join(famille["nom"] for famille in familles)
        demande = f"<accord>{contenu.get('accord', 'celui du CV')}</accord>\n<metiers>{metiers}</metiers>\n<cv>\n{texte[:CV_MAXIMUM]}\n</cv>"
        for famille, profil in zip(familles, repondre_un(generer, PROFILS, demande, Profils).profils, strict=False):
            famille["profil"] = sobre(profil)
