"""Personnes à qui écrire pour une offre : citées par l'annonce, trouvées sur le web ou proposées par un agent."""

import re
import time
from contextlib import suppress

from serveur.adresses import citer, supposer
from serveur.annonces import contrat_de
from serveur.annuaire import Sature, trouver
from serveur.rapprochement import Refus, relier, relier_publication

ORDRE = ["annonce", "publication", "recrutement", "equipe"]
MAXIMUM = 4
JEUNES = re.compile(r"campus|[ée]cole|stage|altern|early|jeunes", re.I)
RECRUTEUR = re.compile(r"recrut|talent", re.I)
CADRE = re.compile(r"responsable|manager|direct|head|lead|chef", re.I)
JOUR = 86_400
RECHERCHES_PAR_JOUR = 40
MEILLEURES = 10
AUCUN = {"date": 0, "liste": [], "ecartes": []}


def verifier(offre, trouvees, regle):
    for trouvee in trouvees:
        try:
            contact = regle(offre, trouvee)
        except Refus:
            continue
        yield supposer(offre, contact["nom"]) | contact


def lire(stockage, cle, court):
    return stockage.lire("personnes", cle, "contacts", court, defaut=AUCUN)


def completer(stockage, cle, court, contacts, **reste):
    actuels = lire(stockage, cle, court)
    connus = {contact["id"]: contact for contact in [*contacts, *actuels["liste"]] if contact["id"] not in actuels["ecartes"]}
    stockage.ecrire("personnes", cle, "contacts", court, valeur=actuels | {"liste": list(connus.values())} | reste)


def priorite(offre):
    """Pour un stage ou une alternance, les personnes chargées des écoles passent d'abord."""
    jeune = contrat_de(offre) != "emploi"
    return lambda contact: (not (jeune and JEUNES.search(contact["role"])), not RECRUTEUR.search(contact["role"]), not CADRE.search(contact["role"]))


def permis(stockage, cle):
    dates = [lire(stockage, cle, court)["date"] for court in stockage.lister("personnes", cle, "contacts")]
    return sum(date > time.time() - JOUR for date in dates) < RECHERCHES_PAR_JOUR


def reperer(stockage, cle, offre):
    """Cherche sur le web et ne garde, par genre, que les personnes dont le lien avec l'offre est vérifié."""
    profils, publications = trouver(stockage, offre)
    retenus = sorted(verifier(offre, profils, relier), key=priorite(offre))
    par_genre = [[contact for contact in retenus if contact["genre"] == genre][:MAXIMUM] for genre in ("recrutement", "equipe")]
    annonces = list(verifier(offre, publications, relier_publication))[:MAXIMUM]
    completer(stockage, cle, offre["id"][:8], [*annonces, *par_genre[0], *par_genre[1]], date=time.time())


def reperer_meilleures(stockage, cle):
    """Contacts des offres les plus proches, cherchés d'avance ; la recherche gratuite s'arrête quand elle est pleine."""
    contenu = stockage.lire("personnes", cle, "contenu")
    notes = {court: sum(analyse["notes"][:2]) for court, analyse in contenu["analyses"].items()}
    restantes = [offre for offre in contenu["offres"] if not lire(stockage, cle, offre["id"][:8])["date"]]
    with suppress(Sature):
        for offre in sorted(restantes, key=lambda offre: -notes.get(offre["id"][:8], 0))[:MEILLEURES]:
            reperer(stockage, cle, offre)


def ecarter(stockage, cle, court, contact):
    actuels = lire(stockage, cle, court)
    reste = {"liste": [garde for garde in actuels["liste"] if garde["id"] != contact], "ecartes": [*actuels["ecartes"], contact]}
    stockage.ecrire("personnes", cle, "contacts", court, valeur=actuels | reste)


def classer(offre, garde):
    """Contacts d'une offre, du lien le plus fort au plus faible."""
    uniques = {contact["id"]: contact for contact in reversed([*citer(offre), *garde["liste"]]) if contact["id"] not in garde["ecartes"]}
    return {"date": garde["date"], "liste": sorted(reversed(uniques.values()), key=lambda contact: ORDRE.index(contact["genre"]))}


def lister(stockage, cle, offre):
    return classer(offre, lire(stockage, cle, offre["id"][:8]))


def montrer(stockage, cle, contenu):
    """Ne lit que les fichiers qui existent : la plupart des offres n'ont pas encore de recherche."""
    gardes = {court: lire(stockage, cle, court) for court in stockage.lister("personnes", cle, "contacts")}
    trouves = {offre["id"][:8]: classer(offre, gardes.get(offre["id"][:8], AUCUN)) for offre in contenu["offres"]}
    return {court: contacts for court, contacts in trouves.items() if contacts["date"] or contacts["liste"]}
