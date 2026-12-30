"""Assortiment du CV à chaque offre par similarité : métier, compétences, ordre des réalisations."""

from serveur.intitules import alleger, intituler
from serveur.lecture import relever
from serveur.sens import encoder, retenir
from serveur.textes import raccourcir


def saluer(offre, faits, nom):
    fait = next((fait for fait in faits if len(fait) < 130), "")
    base = f"Bonjour, je candidate au poste « {alleger(offre['titre'])[:80]} ». {fait} Quelles sont les priorités des premiers mois ? {nom.split()[0]}"
    return raccourcir(base, 300)


def ordonner(cv, lignes, rangs):
    familles = [famille["experiences"] for famille in cv["familles"].values()]
    if any(experiences != familles[0] for experiences in familles):
        return {}
    return {nom: [lignes[rang][1] for rang in rangs if lignes[rang][0] == nom] for nom, _, _ in lignes}


def aplatir(cv):
    premiere = next(iter(cv["familles"].values()))["experiences"]
    return [(nom, rang, ligne) for nom, liste in premiere.items() for rang, ligne in enumerate(liste)]


def adapter(offre, contenu, lignes, famille, savoirs, proximites):
    cv, analyse = contenu["cv"], contenu["analyses"][offre["id"][:8]]
    rangs = sorted(range(len(lignes)), key=lambda rang: -proximites[rang])
    faits = [lignes[rang][2] for rang in rangs if len(lignes[rang][2]) < 190][:2]
    analyse |= {
        "famille": famille,
        "titre_cv": analyse["titre_cv"] if analyse.get("intitule") else intituler(offre["titre"], cv["familles"][famille]["nom"]),
        "cles": [list(cv["competences"])[rang] for rang in (-savoirs).argsort()[:5]],
        "forces": analyse["forces"][:1] + faits,
        "ordre": ordonner(cv, lignes, rangs),
        "profil": cv["familles"][famille].get("profil") or next(filter(None, (autre.get("profil") for autre in cv["familles"].values())), ""),
        "message": saluer(offre, faits, contenu["nom"]),
        "redige": False,
    }


def assortir(contenu, offres):
    cv = contenu["cv"]
    if not cv or not offres:
        return
    lignes, familles = aplatir(cv), list(cv["familles"])
    demandes = encoder([f"{offre['titre']}. {', '.join(relever(offre['description']))}" for offre in offres])
    metiers = demandes @ retenir(*[cv["familles"][nom]["nom"] for nom in familles]).T
    savoirs = demandes @ retenir(*[f"{savoir['titre']} : {savoir['texte']}" for savoir in cv["competences"].values()]).T
    faits = demandes @ retenir(*[ligne for _, _, ligne in lignes] or ["vide"]).T
    for rang, offre in enumerate(offres):
        adapter(offre, contenu, lignes, familles[int(metiers[rang].argmax())], savoirs[rang], faits[rang])
