"""Recherche dans le contenu des annonces : toutes sont notées par calcul matriciel, puis les meilleures sont examinées en détail."""

import numpy as np

from serveur.criteres import couvrir, noter_missions, noter_notions
from serveur.index import FINESSE, charger, ouvrir_annonces
from serveur.sens import retenir

FINALISTES = 300


def moyenne_hautes(valeurs, debuts, nombre):
    """Moyenne des meilleures phrases de chaque annonce."""
    tailles = np.diff(debuts)
    table = np.full((len(tailles), max(tailles.max(), nombre)), -np.inf, dtype=np.float32)
    lignes = np.repeat(np.arange(len(tailles)), tailles)
    table[lignes, np.arange(len(valeurs)) - np.repeat(debuts[:-1], tailles)] = valeurs
    hautes = -np.partition(-table, nombre - 1, axis=1)[:, :nombre]
    presentes = np.isfinite(hautes)
    return np.where(presentes, hautes, 0).sum(axis=1) / np.maximum(presentes.sum(axis=1), 1)


def survoler(index, connus, voulus, lu):
    """Même note que l'examen détaillé pour les missions et les compétences, calculée d'un coup pour toutes les annonces."""
    debuts, titres = index["debuts"], index["debuts"][:-1]
    vecteurs = index["vecteurs"].astype(np.float32) / FINESSE
    metiers = vecteurs @ voulus.T
    titre = np.sort(metiers[titres], axis=1)[:, -3:].mean(axis=1)
    parcours, metier = (vecteurs @ connus.T).max(axis=1), metiers.max(axis=1)
    parcours[titres] = metier[titres] = -1
    couverture = np.array([couvrir(fiche["notions"], lu["notions"], lu.get("raretes", {})) for fiche in index["fiches"]])
    missions = noter_missions(titre, moyenne_hautes(parcours, debuts, 8), moyenne_hautes(metier, debuts, 3))
    return 30 * missions + 25 * noter_notions(couverture)


def fouiller(racine, cles, contrats, lu, vises):
    """Meilleures annonces de tous les sites, avec leur note rapide et leurs vecteurs déjà calculés."""
    passages, voulus, trouvees, vues = retenir(*lu["passages"]), retenir(*(vises or lu["passages"])), [], set()
    for cle in cles:
        for nature in contrats:
            index = charger(racine, cle, nature)
            if not index["fiches"]:
                continue
            vues.update(fiche["url"] for fiche in index["fiches"])
            notes = survoler(index, passages, voulus, lu)
            for rang in np.argsort(-notes)[:FINALISTES]:
                debut, fin = index["debuts"][rang : rang + 2]
                trouvees.append((float(notes[rang]), cle, index["fiches"][rang]["url"], index["vecteurs"][debut:fin].astype(np.float32) / FINESSE))
    finalistes = sorted(trouvees, key=lambda trouvee: -trouvee[0])[:FINALISTES]
    sites = {site for _, site, *_ in finalistes}
    offres = {offre["url"]: offre for cle in sites for offre in ouvrir_annonces(racine, cle, [url for _, site, url, _ in finalistes if site == cle])}
    return [(note, offres[url], vecteurs) for note, _, url, vecteurs in finalistes], vues
