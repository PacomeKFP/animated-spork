"""Assortiment du CV à chaque offre par similarité : métier, ordre des réalisations et des compétences."""

from serveur.documents import lister_faits, reperer
from serveur.intitules import alleger, intituler
from serveur.lecture import relever
from serveur.sens import encoder, retenir
from serveur.textes import raccourcir


def saluer(offre, faits, nom):
    fait = next((fait for fait in faits if len(fait) < 130), "")
    base = f"Bonjour, je candidate au poste « {alleger(offre['titre'])[:80]} ». {fait} Quelles sont les priorités des premiers mois ? {nom.split()[0]}"
    return raccourcir(base, 300)


def classer(proximites):
    return [int(rang) for rang in (-proximites).argsort(kind="stable")]


def adapter(offre, contenu, famille, ordre, faits):
    cv, analyse = contenu["cv"], contenu["analyses"][offre["id"][:8]]
    profils = [cv["familles"][famille].get("profil"), *(autre.get("profil") for autre in cv["familles"].values())]
    analyse |= {
        "famille": famille,
        "titre_cv": analyse["titre_cv"] if analyse.get("intitule") else intituler(offre["titre"], cv["familles"][famille]["nom"]),
        "forces": analyse["forces"][:1] + faits,
        "ordre": ordre,
        "profil": next(filter(None, profils), ""),
        "message": saluer(offre, faits, contenu["nom"]),
        "redige": False,
    }


def assortir(contenu, offres, principal):
    if not contenu["cv"] or not offres:
        return
    familles, groupes = contenu["cv"]["familles"], reperer(principal)
    faits = [fait for fait in lister_faits(principal) if len(fait) < 190] or [""]
    demandes = encoder([f"{offre['titre']}. {', '.join(relever(offre['description']))}" for offre in offres])
    metiers = demandes @ retenir(*[famille["nom"] for famille in familles.values()]).T
    proches = demandes @ retenir(*faits).T
    ordres = {cle: demandes @ retenir(*textes).T for cle, textes in groupes.items()}
    for rang, offre in enumerate(offres):
        ordre = {cle: classer(notes[rang]) for cle, notes in ordres.items()}
        adapter(offre, contenu, list(familles)[int(metiers[rang].argmax())], ordre, [faits[i] for i in classer(proches[rang])[:2] if faits[i]])
