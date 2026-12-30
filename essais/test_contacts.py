"""Contacts d'une offre : seules les personnes vraiment reliées à elle sont gardées."""

from pathlib import Path

import pytest

from essais.conftest import OFFRE
from essais.test_serveur import ajouter, entrer
from serveur import annuaire
from serveur.adresses import citer, supposer
from serveur.profils import lire_resultats
from serveur.rapprochement import Refus, meme_entreprise, relier

TROUVES = lire_resultats((Path(__file__).parent / "profils.txt").read_text(encoding="utf-8"))
PARIS = OFFRE | {"lieu": "Paris, Île-de-France"}


@pytest.fixture
def recherches(monkeypatch):
    faites = []
    monkeypatch.setattr(annuaire, "interroger", lambda requete, *_: faites.append(requete) or TROUVES)
    return faites


def lire(site, personne):
    return next(iter(site.get("/api/moi", headers=entrer(personne)).json()["contacts"].values()))


def test_une_personne_doit_etre_en_poste_pres_de_l_offre():
    campus, audit, marseille, partie = TROUVES["profils"]
    assert (relier(PARIS, campus)["genre"], relier(PARIS, campus)["preuve"]) == ("recrutement", "En poste à La Défense, à 8 km de l'offre")
    assert (relier(PARIS, audit)["nom"], relier(PARIS, audit)["genre"]) == ("Sacha Exemple", "equipe")
    with pytest.raises(Refus, match="Marseille est à 6"):
        relier(PARIS, marseille)
    with pytest.raises(Refus, match="ne travaille pas aujourd'hui"):
        relier(PARIS, partie)


@pytest.mark.parametrize(
    ("offre", "employeur", "attendu"),
    [
        ("Siemens Smart Infrastructure", "Siemens", True),
        ("KPMG France", "KPMG", True),
        ("BNP Paribas", "BNP Paribas CIB", True),
        ("La Banque Postale", "La Poste", False),
        ("Free", "Free-Work", False),
        ("Groupe", "France", False),
    ],
)
def test_deux_noms_designent_la_meme_entreprise(offre, employeur, attendu):
    assert meme_entreprise(offre, employeur) is attendu


def test_la_recherche_ne_part_qu_une_fois_par_mois(site, recherches):
    personne = ajouter(site)
    offre = site.get("/api/moi", headers=entrer(personne)).json()["contenu"]["offres"][0]["id"]
    for _ in range(2):
        assert site.post(f"/api/moi/offres/{offre}/contacts", headers=entrer(personne)).status_code == 200
    assert len(recherches) == 3
    vus = lire(site, personne)["liste"]
    assert [(contact["nom"], contact["genre"]) for contact in vus] == [
        ("Charlie Exemple", "publication"),
        ("Dominique Exemple", "recrutement"),
        ("Sacha Exemple", "equipe"),
    ]


def test_une_personne_retiree_ne_revient_pas(site, recherches):
    personne = ajouter(site)
    acces, offre = entrer(personne), site.get("/api/moi", headers=entrer(personne)).json()["contenu"]["offres"][0]["id"]
    site.post(f"/api/moi/offres/{offre}/contacts", headers=acces)
    retiree = lire(site, personne)["liste"][0]["id"]
    assert site.delete(f"/api/moi/offres/{offre}/contacts/{retiree}", headers=acces).status_code == 200
    site.post(f"/api/moi/offres/{offre}/contacts", headers=acces)
    assert retiree not in [contact["id"] for contact in lire(site, personne)["liste"]]


def test_les_adresses_de_l_annonce_deviennent_des_contacts():
    texte = (
        "Mission handicap : handicap@banque.fr. " + "Nous formons nos équipes chaque année. " * 5 + "Écrire à alix.exemple@banque.fr ou recrutement@banque.fr."
    )
    offre = OFFRE | {"description": texte}
    assert [(contact["nom"], contact["courriel"]) for contact in citer(offre)] == [
        ("Alix Exemple", "alix.exemple@banque.fr"),
        ("Recrutement Banque", "recrutement@banque.fr"),
    ]
    assert supposer(offre, "Sacha Exemple") == {"courriel": "sacha.exemple@banque.fr", "suppose": True}
    assert supposer(OFFRE, "Sacha Exemple") == {}
