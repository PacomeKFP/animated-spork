"""Recherche dans le contenu des annonces : un premier tri sur leur résumé, une note sur chaque phrase, puis l'examen détaillé des meilleures."""

import numpy as np

from serveur.criteres import couvrir, noter_missions, noter_notions
from serveur.index import FINESSE, charger, extraire, garder, ouvrir_annonces
from serveur.sens import retenir

FINALISTES = 300
PART, MINIMUM = 0.1, 2_500


def moyenne_hautes(valeurs, debuts, nombre):
    """Moyenne des meilleures phrases de chaque annonce."""
    tailles = np.diff(debuts)
    table = np.full((len(tailles), max(tailles.max(), nombre)), -np.inf, dtype=np.float32)
    lignes = np.repeat(np.arange(len(tailles)), tailles)
    table[lignes, np.arange(len(valeurs)) - np.repeat(debuts[:-1], tailles)] = valeurs
    hautes = -np.partition(-table, nombre - 1, axis=1)[:, :nombre]
    presentes = np.isfinite(hautes)
    return np.where(presentes, hautes, 0).sum(axis=1) / np.maximum(presentes.sum(axis=1), 1)


def noter_competences(index, lu):
    return 25 * noter_notions(np.array([couvrir(fiche["notions"], lu["notions"], lu.get("raretes", {})) for fiche in index["fiches"]]))


def lire_vecteurs(entiers):
    return entiers.astype(np.float32) / FINESSE


def ouvrir_index(racine, cles, contrats):
    """Contenus déjà calculés des sites demandés, un ensemble par nature de contrat."""
    for cle in cles:
        for nature in contrats:
            index = charger(racine, cle, nature)
            if index["fiches"]:
                yield cle, index


def retrouver(racine, cles, contrats, urls):
    """Vecteurs déjà calculés des annonces qu'une personne a dans son espace."""
    return {
        fiche["id"]: lire_vecteurs(vecteurs) for _, index in ouvrir_index(racine, cles, contrats) for fiche, vecteurs in zip(*garder(index, urls), strict=True)
    }


def ecarter(index, connus, voulus, lu):
    """Garde une annonce sur dix d'après son intitulé, son résumé et ses compétences : les autres n'ont rien à voir avec ce CV."""
    garder = max(MINIMUM, int(PART * len(index["fiches"])))
    if len(index["fiches"]) <= garder:
        return index
    titres, resumes = (lire_vecteurs(vecteurs) for vecteurs in (index["vecteurs"][index["debuts"][:-1]], index["resumes"]))
    titre = np.sort(titres @ voulus.T, axis=1)[:, -3:].mean(axis=1)
    missions = 0.24 * titre + 0.38 * (resumes @ connus.T).max(axis=1) + 0.38 * (resumes @ voulus.T).max(axis=1)
    return extraire(index, np.sort(np.argpartition(-(300 * missions + noter_competences(index, lu)), garder)[:garder]))


def survoler(index, connus, voulus, lu):
    """Même note que l'examen détaillé pour les missions et les compétences, calculée d'un coup pour toutes les annonces."""
    debuts, titres = index["debuts"], index["debuts"][:-1]
    vecteurs = lire_vecteurs(index["vecteurs"])
    metiers = vecteurs @ voulus.T
    titre = np.sort(metiers[titres], axis=1)[:, -3:].mean(axis=1)
    parcours, metier = (vecteurs @ connus.T).max(axis=1), metiers.max(axis=1)
    parcours[titres] = metier[titres] = -1
    missions = noter_missions(titre, moyenne_hautes(parcours, debuts, 8), moyenne_hautes(metier, debuts, 3))
    return 30 * missions + noter_competences(index, lu)


def fouiller(racine, cles, contrats, lu, vises):
    """Meilleures annonces de tous les sites, avec leur note rapide et leurs vecteurs déjà calculés."""
    passages, voulus, trouvees, vues = retenir(*lu["passages"]), retenir(*(vises or lu["passages"])), [], set()
    for cle, index in ouvrir_index(racine, cles, contrats):
        vues.update(fiche["url"] for fiche in index["fiches"])
        index = ecarter(index, passages, voulus, lu)
        notes = survoler(index, passages, voulus, lu)
        for rang in np.argsort(-notes)[:FINALISTES]:
            debut, fin = index["debuts"][rang : rang + 2]
            trouvees.append((float(notes[rang]), cle, index["fiches"][rang]["url"], lire_vecteurs(index["vecteurs"][debut:fin])))
    finalistes = sorted(trouvees, key=lambda trouvee: -trouvee[0])[:FINALISTES]
    sites = {site for _, site, *_ in finalistes}
    offres = {offre["url"]: offre for cle in sites for offre in ouvrir_annonces(racine, cle, [url for _, site, url, _ in finalistes if site == cle])}
    return [(note, offres[url], vecteurs) for note, _, url, vecteurs in finalistes], vues
