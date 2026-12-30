"""CV importé, récits, espace sans CV et nouvelle recherche."""

import json
from pathlib import Path

import pytest

from essais.conftest import CV
from essais.test_serveur import ADMIN, ajouter, entrer
from serveur import documents, principal, recits

EXEMPLE = json.loads((Path(__file__).parent / "document.json").read_text(encoding="utf-8"))
RECIT = "Je m'appelle Awa, j'ai fait de l'audit interne et je cherche un stage de contrôle interne à Paris dès mars. J'ai le permis B."


def lire(site, personne):
    return site.get("/api/moi", headers=entrer(personne)).json()


def ouvrir(site, **champs):
    assert site.post("/api/admin/personnes", data=champs, headers=ADMIN).status_code == 200
    return site.get("/api/admin", headers=ADMIN).json()["personnes"][-1]


def test_le_cv_d_une_offre_part_du_cv_de_la_personne():
    adapte = documents.adapter(EXEMPLE["document"], EXEMPLE["analyse"])
    profil, experiences, competences = adapte["sections"]
    lus = {
        "titre": adapte["entete"]["titre"],
        "disponibilite": adapte["entete"]["disponibilite"],
        "profil": profil["elements"][0]["lignes"],
        "lignes": experiences["elements"][0]["lignes"],
        "competences": [element["titre"] for element in competences["elements"]],
    }
    assert lus == EXEMPLE["attendu"]


def test_sans_demande_un_cv_importe_garde_son_titre_et_son_profil():
    adapte = documents.adapter(EXEMPLE["document"], EXEMPLE["analyse"] | {"redige": False})
    assert (adapte["entete"]["titre"], adapte["sections"][0]["elements"][0]["lignes"]) == ("Auditrice", ["Mon profil."])


def test_un_cv_importe_devient_le_cv_principal(site):
    donnees = {"document": json.dumps(EXEMPLE["document"])}
    assert site.post("/api/admin/personnes", files={"fichier": ("awa.txt", CV.encode())}, data=donnees, headers=ADMIN).status_code == 200
    personne = site.get("/api/admin", headers=ADMIN).json()["personnes"][-1]
    espace = lire(site, personne)
    analyse = next(iter(espace["contenu"]["analyses"].values()))
    assert espace["principal"]["entete"]["titre"] == "Auditrice"
    assert sorted(analyse["ordre"]) == ["competences", "experiences.experiences-0"]
    cv = principal.lire_cv_offre(site.app.state.stockage, personne["cle"], espace["contenu"], espace["contenu"]["offres"][0]["id"])
    assert cv["style"] == {"modele": "cv-importe"}


def test_une_mise_en_page_abimee_est_refusee(site):
    reponse = site.post("/api/admin/personnes", files={"fichier": ("awa.txt", CV.encode())}, data={"document": "{}"}, headers=ADMIN)
    assert reponse.status_code == 422


def test_un_espace_se_cree_avec_un_recit(site):
    personne = ouvrir(site, nom="Awa", recit=RECIT)
    espace = lire(site, personne)
    assert espace["etat"]["etape"] == "pret"
    assert espace["contenu"]["offres"]
    assert [fait["valeur"] for fait in espace["recits"][0]["faits"]] == ["Permis B"]
    assert espace["principal"]["entete"]["nom"] == "Awa"


@pytest.mark.parametrize("champs", [{}, {"nom": "Awa", "recit": "Bonjour"}])
def test_un_espace_vide_ou_un_recit_trop_court_est_refuse(site, champs):
    assert site.post("/api/admin/personnes", data=champs, headers=ADMIN).status_code == 422


def test_la_personne_commence_seule_depuis_son_lien(site):
    personne = ouvrir(site, nom="Awa")
    assert lire(site, personne)["etat"]["etape"] == "accueil"
    assert site.post("/api/moi/depart", headers=entrer(personne)).status_code == 422
    assert site.post("/api/moi/depart", data={"objectif": RECIT}, headers=entrer(personne)).status_code == 200
    espace = lire(site, personne)
    assert (espace["etat"]["etape"], espace["recits"][0]["texte"]) == ("pret", RECIT)


def test_une_nouvelle_recherche_garde_les_offres_et_les_retouches(site):
    personne = ajouter(site)
    note = {"json": json.dumps(EXEMPLE["document"]), "date": 5}
    site.put("/api/moi/notes/cv-abc", json=note, headers=entrer(personne))
    demandes = [site.post("/api/moi/depart", data={"objectif": f"Un stage de contrôle interne {rang}"}, headers=entrer(personne)) for rang in range(7)]
    assert [demande.status_code for demande in demandes] == [200] * 6 + [429]
    espace = lire(site, personne)
    assert espace["objectif"] == "Un stage de contrôle interne 5"
    assert (len(espace["contenu"]["offres"]), "cv-abc" in espace["notes"]) == (1, True)
    assert not site.app.state.stockage.lire("personnes", personne["cle"], "fiche").get("reorienter")


def test_un_nouveau_cv_remplace_l_ancien(site):
    personne = ajouter(site)
    donnees = {"document": json.dumps(EXEMPLE["document"])}
    site.put("/api/moi/notes/cv-base", json={"json": '{"entete": {"titre": "Retouché"}, "sections": []}', "date": 5}, headers=entrer(personne))
    assert site.post("/api/moi/depart", files={"fichier": ("neuf.txt", CV.encode())}, data=donnees, headers=entrer(personne)).status_code == 200
    espace = lire(site, personne)
    assert espace["principal"]["entete"]["titre"] == "Auditrice"
    notes = {nom: json.loads(note["json"]) for nom, note in espace["notes"].items()}
    (range_,) = notes["mes-cv"]
    assert (notes["cv-base"], range_["nom"], notes[range_["cle"]]["entete"]["titre"]) == (None, "Ancien CV principal", "Retouché")


def test_le_meme_cv_depose_deux_fois_ne_laisse_pas_de_double(site):
    personne = ajouter(site)
    for _ in range(2):
        depot = {"files": {"fichier": ("neuf.txt", CV.encode())}, "data": {"document": json.dumps(EXEMPLE["document"])}}
        assert site.post("/api/moi/depart", **depot, headers=entrer(personne)).status_code == 200
    assert len(json.loads(lire(site, personne)["notes"]["mes-cv"]["json"])) == 1


def test_les_recits_se_rangent_se_corrigent_et_s_effacent(site):
    personne = ajouter(site)
    acces = entrer(personne)
    identifiant = site.post("/api/moi/recits", json={"texte": RECIT, "origine": "dicte"}, headers=acces).json()
    corrige = [{"theme": "identite", "nom": "Permis", "valeur": "Permis B depuis 2024"}]
    assert site.put(f"/api/moi/recits/{identifiant}", json=corrige, headers=acces).status_code == 200
    assert "Permis : Permis B depuis 2024" in recits.rassembler(site.app.state.stockage, personne["cle"])
    assert site.delete(f"/api/moi/recits/{identifiant}", headers=acces).status_code == 200
    assert lire(site, personne)["recits"] == []


def test_un_long_recit_se_decoupe_entre_deux_phrases():
    morceaux = recits.decouper("Une phrase assez courte. " * 600)
    assert len(morceaux) == 3
    assert all(morceau.endswith(".") for morceau in morceaux)


def test_la_dictee_demande_un_lien(site):
    son = {"son": ("voix.webm", b"abc")}
    assert site.post("/api/dictee", files=son).status_code == 401
    assert site.post("/api/dictee", files=son, headers=entrer(ajouter(site))).json() == "3 octets entendus"
