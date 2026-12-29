"""Mise en forme des entrées du catalogue et lecture des fiches retenues."""

import re
from concurrent.futures import ThreadPoolExecutor, as_completed

from serveur.annonces import NOMS, annonce, lire_page, obtenir
from serveur.lieux import chercher
from serveur.plateformes import NOMS as SITES
from serveur.textes import depuis_html
from serveur.tri import SANS_FICHE, nature

APERCU = "Cette plateforme réserve le détail de l'annonce à son site. Ouvre le lien pour lire les missions et postuler."


def separer_ville(titre):
    mots = re.sub(r"\s+france(\s\d+)?$", "", titre).split()
    for taille in range(min(5, len(mots) - 1), 0, -1):
        if commune := chercher(" ".join(mots[-taille:])):
            return " ".join(mots[:-taille]), commune["nom"]
    return " ".join(mots), ""


def presenter(ligne):
    titre, lieu = ligne["titre"], ligne["lieu"]
    if ligne["plateforme"] == "letudiant":
        titre, lieu = separer_ville(titre)
    if ligne["plateforme"] == "jungle":
        ville = re.search(r"/jobs/[^/_]+_([^/_]+)", ligne["url"])
        lieu = ville[1].replace("-", " ").title() if ville else ""
    titre = re.sub(r"\bh f\b", "H/F", titre[:1].upper() + titre[1:])
    suite = {"publiee": ligne["date"], "detail": ligne["detail"], "plateforme": ligne["plateforme"], "contrat": NOMS[nature(titre)]}
    return annonce(ligne["url"], titre, ligne["entreprise"].title(), lieu, **suite)


def interroger(fonctions, recherche):
    demandes = [(cle, *acces, mot, contrat) for cle, acces in fonctions.items() for mot in recherche["mots"][:8] for contrat in recherche["contrats"]]

    def essayer(demande):
        cle, fonction, reglage, mot, contrat = demande
        try:
            return [offre | {"plateforme": cle} for offre in fonction(mot, contrat, reglage)]
        except Exception:
            return []

    with ThreadPoolExecutor(16) as equipe:
        return [offre for lot in equipe.map(essayer, demandes) for offre in lot]


def lire_detail(adresse):
    lu = obtenir(adresse).json()
    stage = lu.get("pageProps", {}).get("offreDeStage", {})
    sections = [(partie.get("title", ""), partie.get("text")) for partie in lu.get("jobAd", {}).get("sections", {}).values()]
    sections += [(liste["text"], liste["content"]) for liste in lu.get("lists", [])]
    corps = stage.get("description") or lu.get("content") or lu.get("description") or ""
    html = corps + "".join(f"<h3>{titre}</h3>{texte}" for titre, texte in sections if texte) + (lu.get("additional") or "")
    suite = {"url": stage["urlDeCandidature"]} if stage.get("urlDeCandidature") else {}
    return suite | {"description": depuis_html(depuis_html(html) if "&lt;" in html else html)}


def completer(offre):
    detail, site = offre.pop("detail", ""), offre.pop("plateforme")
    offre["source"] = SITES.get(site, site)
    if site in SANS_FICHE:
        return offre | {"apercu": True}
    if detail:
        return offre | lire_detail(detail)
    return offre if offre["description"] else (lire_page(offre["url"], offre["source"]) or offre)


def lire_annonces(offres, delai=75):
    equipe = ThreadPoolExecutor(20)
    travaux = [equipe.submit(completer, offre) for offre in offres]
    try:
        for travail in as_completed(travaux, timeout=delai):
            if not travail.exception():
                yield travail.result()
    except TimeoutError:
        pass
    finally:
        equipe.shutdown(wait=False, cancel_futures=True)
