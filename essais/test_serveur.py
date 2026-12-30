"""Vérifications du serveur : `pytest essais`."""

import json

import httpx
import numpy as np
import pytest

from essais.conftest import CV, OFFRE, encoder
from serveur import annonces, apports, bareme, collecte, criteres, index, lecture, notation, notes, priorites, recherche, rythme, sens, tri
from serveur.espace import Espace
from serveur.stockage import Stockage

ADMIN = {"Authorization": "Bearer cle-admin"}
ACCES = {"identifiant": "id", "secret": "tres-secret"}
COLLEE = {nom: OFFRE[nom] for nom in ("titre", "entreprise", "lieu", "description")} | {"contrat": "Stage", "url": "https://exemple.fr/2"}
CALCULES = ["notes", "verdict", "vigilance", "presents", "absents"]
CLOTURES = [(0, "Stage audit", "2020-01-31"), (1, "Stage contrôle", "2020-01-31"), (2, "Stage risques", "2999-12-31")]


def ajouter(site, nom="awa.txt"):
    site.put("/api/admin/plateformes/francetravail", json=ACCES, headers=ADMIN)
    assert site.post("/api/admin/personnes", files={"fichier": (nom, CV.encode())}, headers=ADMIN).status_code == 200
    return site.get("/api/admin", headers=ADMIN).json()["personnes"][-1]


def entrer(personne):
    return {"Authorization": f"Bearer {personne['jeton']}"}


def test_un_cv_devient_un_espace(site):
    personne = ajouter(site)
    assert (personne["nom"], personne["offres"], personne["etat"]["etape"]) == ("Awa Diop", 1, "pret")
    contenu = site.get("/api/moi", headers=entrer(personne)).json()["contenu"]
    analyse = next(iter(contenu["analyses"].values()))
    assert {"Audit interne", "Excel"} <= set(analyse["presents"])
    assert "Gestion des risques" in analyse["absents"]
    assert sorted(analyse["ordre"]["competences"]) == [0, 1, 2]
    assert contenu["cv"]["identite"]["lieu"] == "Les Ulis, Essonne (91)"


def test_un_chiffre_invente_est_retire(site):
    contenu = site.get("/api/moi", headers=entrer(ajouter(site))).json()["contenu"]
    assert "12 processus" in next(iter(contenu["analyses"].values()))["profil"]
    assert "400" not in next(iter(contenu["analyses"].values()))["profil"]


def test_chaque_lien_ouvre_son_seul_espace(site):
    awa, ben = ajouter(site), ajouter(site, "ben.txt")
    site.put("/api/moi/notes/suivi", json={"json": '{"a":"postule"}', "date": 5}, headers=entrer(awa))
    assert site.get("/api/moi", headers=entrer(awa)).json()["notes"]["suivi"]["date"] == 5
    assert site.get("/api/moi", headers=entrer(ben)).json()["notes"] == {}
    assert site.get("/api/admin", headers=entrer(awa)).status_code == 401


@pytest.mark.parametrize("jeton", ["", "Bearer ", "Bearer faux", "Bearer é".encode()])
def test_un_lien_inconnu_est_refuse(site, jeton):
    ajouter(site)
    assert site.get("/api/moi", headers={"Authorization": jeton}).status_code == 401
    assert site.get("/api/admin", headers={"Authorization": jeton}).status_code == 401


def test_changer_ou_supprimer_ferme_le_lien(site):
    personne = ajouter(site)
    site.post(f"/api/admin/personnes/{personne['cle']}/lien", headers=ADMIN)
    assert site.get("/api/moi", headers=entrer(personne)).status_code == 401
    site.delete(f"/api/admin/personnes/{personne['cle']}", headers=ADMIN)
    assert site.get("/api/admin", headers=ADMIN).json()["personnes"] == []


def test_une_note_ancienne_ne_remplace_pas_la_recente(site):
    personne = ajouter(site)
    for date in (9, 4):
        site.put("/api/moi/notes/suivi", json={"json": str(date), "date": date}, headers=entrer(personne))
    assert site.get("/api/moi", headers=entrer(personne)).json()["notes"]["suivi"]["json"] == "9"


def test_les_secrets_ne_ressortent_jamais(site, tmp_path):
    ajouter(site)
    site.put("/api/admin/ia", json={"moteur": "api", "adresse": "https://a.fr", "modele": "m", "cle": "cle-privee"}, headers=ADMIN)
    disque = "".join(chemin.read_text(encoding="utf-8") for chemin in (tmp_path / "donnees").rglob("*.json"))
    reponse = site.get("/api/admin", headers=ADMIN).text
    assert all(secret not in texte for secret in ("cle-privee", "tres-secret") for texte in (disque, reponse))
    site.put("/api/admin/ia", json={"moteur": "api", "adresse": "https://autre.fr", "modele": "m"}, headers=ADMIN)
    assert site.get("/api/admin", headers=ADMIN).json()["ia"]["cle_presente"] is False


def test_annonce_collee_sans_doublon(site):
    personne = ajouter(site)
    for _ in range(2):
        site.post(f"/api/admin/personnes/{personne['cle']}/annonces", json=COLLEE, headers=ADMIN)
    assert site.get("/api/admin", headers=ADMIN).json()["personnes"][0]["offres"] == 2


def test_une_offre_deja_connue_est_ecartee(site):
    personne = ajouter(site)
    site.post(f"/api/admin/personnes/{personne['cle']}/actualiser", headers=ADMIN)
    assert site.get("/api/admin", headers=ADMIN).json()["personnes"][0]["offres"] == 1


def test_fichiers_et_chemins_refuses(site):
    for nom, contenu in (("cv.exe", b"x"), ("cv.pdf", b"faux"), ("cv.txt", b"court")):
        assert site.post("/api/admin/personnes", files={"fichier": (nom, contenu)}, headers=ADMIN).status_code == 422
    assert site.post("/api/admin/personnes/..%2Fia/actualiser", headers=ADMIN).status_code in (404, 422)


def test_les_textes_d_une_offre_se_demandent(site):
    personne = ajouter(site)
    contenu = site.get("/api/moi", headers=entrer(personne)).json()["contenu"]
    assert site.post(f"/api/moi/offres/{contenu['offres'][0]['id']}/texte", headers=entrer(personne)).status_code == 200
    assert site.get("/api/moi", headers=entrer(personne)).json()["contenu"]["analyses"][contenu["offres"][0]["id"][:8]]["redige"] is True


def test_les_themes_partages_arrivent_chez_chacun(site):
    personne = ajouter(site)
    theme = {"cle": "a", "nom": "A", "genre": "Mes thèmes", "style": {"teinte": "#111111", "taille": 1.1, "capitales": True}}
    assert site.put("/api/admin/themes", json=[theme], headers=ADMIN).status_code == 200
    assert site.get("/api/moi", headers=entrer(personne)).json()["themes"] == [theme]


def test_une_image_de_theme_exige_un_lien(site):
    image = {"image": "data:image/png;base64,AA==", "choix": {"titres": ["nu"]}}
    assert site.post("/api/themes/image", json=image).status_code == 401


def test_une_demande_repetee_ne_relance_rien(site):
    personne = ajouter(site)
    contenu = site.get("/api/moi", headers=entrer(personne)).json()["contenu"]
    demandes = []
    site.app.state.rediger = lambda *demande: demandes.append(demande)
    chemin = f"/api/moi/offres/{contenu['offres'][0]['id']}/texte"
    assert [site.post(chemin, headers=entrer(personne)).status_code for _ in range(2)] == [200, 200]
    assert len(demandes) == 1
    assert next(iter(site.get("/api/moi/etat", headers=entrer(personne)).json()["textes"].values()))["etape"] == "encours"


def test_la_personne_ne_relance_pas_deux_recherches_de_suite(site):
    personne = ajouter(site)
    assert site.post("/api/moi/actualiser", headers=entrer(personne)).status_code == 429
    assert site.post("/api/admin/actualiser", headers=ADMIN).json() == 1


def test_les_notes_de_la_personne_arrivent_au_modele(site):
    personne = ajouter(site)
    principal = site.get("/api/moi", headers=entrer(personne)).json()["principal"]
    principal["sections"][0]["elements"][0]["lignes"].append("Projet <b>Kubernetes</b> mené seule.")
    note = {"json": json.dumps(principal), "date": 5}
    assert site.put("/api/moi/notes/cv-base", json=note, headers=entrer(personne)).status_code == 200
    stockage = site.app.state.stockage
    assert "Kubernetes" in apports.enrichir(stockage, stockage.lister("personnes")[0], "CV")


def test_un_ancien_espace_sans_date_peut_relancer(site):
    personne = ajouter(site)
    stockage = site.app.state.stockage
    cle = stockage.lister("personnes")[0]
    stockage.ecrire("personnes", cle, "etat", valeur={"etape": "pret", "detail": "", "date": 0})
    assert site.post("/api/moi/actualiser", headers=entrer(personne)).status_code == 200


def test_le_rythme_relance_seulement_les_espaces_en_retard(site):
    ajouter(site)
    stockage, relances = site.app.state.stockage, []
    cle = stockage.lister("personnes")[0]
    site.put("/api/admin/rythme", json={"rythme": "triple"}, headers=ADMIN)
    assert rythme.relancer_echues(stockage, relances.append) == 0
    etat = stockage.lire("personnes", cle, "etat")
    stockage.ecrire("personnes", cle, "etat", valeur=etat | {"depuis": etat["depuis"] - 4 * rythme.JOUR})
    assert rythme.relancer_echues(stockage, relances.append) == 1
    assert relances == [cle]


def fiche(numero, titre="Stage audit interne"):
    return {
        "url": f"https://exemple.fr/{numero}",
        "titre": titre,
        "entreprise": "Banque",
        "lieu": "",
        "date": "2026-12-28",
        "detail": "",
        "plateforme": "stagefr",
    }


def completer(offre):
    codes = {"refus": 403, "disparue": 404}
    if code := codes.get(offre["url"].split("/")[-1]):
        raise httpx.HTTPStatusError("", request=None, response=httpx.Response(code))
    return {cle: valeur for cle, valeur in offre.items() if cle != "plateforme"} | {"description": OFFRE["description"]}


def test_la_recherche_lit_le_contenu_des_annonces_publiees(tmp_path, monkeypatch):
    monkeypatch.setattr(collecte, "INTERVALLE", 0)
    monkeypatch.setattr(
        collecte, "completer", lambda offre: completer(offre) | ({"description": "Entretien des espaces verts. " * 12} if "vague" in offre["url"] else {})
    )
    for module in (sens, notation):
        monkeypatch.setattr(module, "encoder", encoder)
    depot, lu = Stockage(tmp_path), {"passages": [OFFRE["description"][:200]], "notions": {"Excel": 1}}

    def chercher():
        index.indexer(depot, "stagefr")
        trouvees, vues = recherche.fouiller(tmp_path, ["stagefr"], ["stage"], lu, ["Audit"])
        return [offre["url"] for _, offre, _ in trouvees], vues

    collecte.collecter(depot, "stagefr", [fiche("1/vague", "Stage"), fiche(2, "Stage"), fiche("3/disparue")], 60)
    assert index.en_retard(depot, ["stagefr"]) == 2
    assert chercher() == (["https://exemple.fr/2", "https://exemple.fr/1/vague"], {"https://exemple.fr/2", "https://exemple.fr/1/vague"})
    assert index.en_retard(depot, ["stagefr"]) == 0
    collecte.collecter(depot, "stagefr", [fiche(2, "Stage"), fiche("4/disparue")], 60)
    assert chercher()[0] == ["https://exemple.fr/2"]


def test_la_moyenne_des_meilleures_phrases():
    valeurs, debuts = np.array([-1, 0.9, 0.1, 0.5, -1, 0.3]), np.array([0, 4, 6])
    assert np.allclose(recherche.moyenne_hautes(valeurs, debuts, 2), [0.7, -0.35])


def test_la_note_rapide_est_celle_de_l_examen_detaille():
    tirage = np.random.default_rng(1)
    vecteurs, connus, voulus = (
        lignes / np.linalg.norm(lignes, axis=1, keepdims=True) for lignes in (tirage.random((12, 64)), tirage.random((9, 64)), tirage.random((4, 64)))
    )
    lu = {"notions": {"Excel": 1}, "raretes": {"Excel": 3}}
    fiches = [{"notions": {"Excel": 1, "SQL": 1}}]
    rapide = recherche.survoler({"fiches": fiches, "debuts": np.array([0, 12]), "vecteurs": vecteurs * index.FINESSE}, connus, voulus, lu)[0]
    missions = criteres.noter_missions(*notation.mesurer(vecteurs, connus, voulus))
    assert np.isclose(rapide, 30 * missions + 25 * criteres.noter_notions(3 / 7))


def test_le_premier_tri_garde_les_meilleures_annonces(monkeypatch):
    monkeypatch.setattr(recherche, "MINIMUM", 0)
    tirage = np.random.default_rng(2)
    normer = lambda lignes: lignes / np.linalg.norm(lignes, axis=1, keepdims=True)  # noqa: E731
    metiers = normer(tirage.normal(size=(20, 64)))
    annonces = [np.rint(normer(metiers[rang % 20] + 0.1 * tirage.normal(size=(9, 64))) * index.FINESSE).astype(np.int8) for rang in range(400)]
    fiches = [{"url": str(rang), "notions": {}} for rang in range(400)]
    entier = {"fiches": fiches, "debuts": np.arange(401) * 9, "vecteurs": np.concatenate(annonces), "resumes": index.resumer(annonces)}
    lu = {"notions": {}}
    garde = recherche.ecarter(entier, metiers[:1], metiers[:1], lu)
    assert len(garde["fiches"]) == 40
    assert sum(int(fiche["url"]) % 20 == 0 for fiche in garde["fiches"]) == 20
    notes = recherche.survoler(entier, metiers[:1], metiers[:1], lu)
    assert np.allclose(recherche.survoler(garde, metiers[:1], metiers[:1], lu), [notes[int(fiche["url"])] for fiche in garde["fiches"]])


def test_la_meme_annonce_sous_un_autre_nom_est_un_double():
    autre = OFFRE | {"entreprise": "Cabinet sans rapport"}
    assert tri.est_double(autre, [OFFRE])
    assert not tri.est_double(autre | {"description": "Un tout autre poste, avec des missions différentes."}, [OFFRE])


def test_un_reveil_du_modele_prepare_plusieurs_textes(site):
    personne, stockage = ajouter(site), site.app.state.stockage
    contenu = stockage.lire("personnes", personne["cle"], "contenu")
    offre, analyse = contenu["offres"][0], next(iter(contenu["analyses"].values())) | {"redige": False}
    offres = [offre | {"id": f"{rang}" * 64} for rang in range(3)]
    valeur = contenu | {"offres": offres, "analyses": {copie["id"][:8]: analyse for copie in offres}}
    stockage.ecrire("personnes", personne["cle"], "contenu", valeur=valeur)
    notes.poser_note(stockage, personne["cle"], "suivi", {offres[2]["id"]: "ecarte"})
    site.post(f"/api/moi/offres/{offres[1]['id']}/texte", headers=entrer(personne))
    analyses = site.get("/api/moi", headers=entrer(personne)).json()["contenu"]["analyses"]
    assert [analyses[copie["id"][:8]]["redige"] for copie in offres] == [True, True, False]


def test_un_releve_tronque_ne_vide_pas_le_fonds(tmp_path, monkeypatch):
    monkeypatch.setattr(collecte, "completer", completer)
    monkeypatch.setattr(collecte, "INTERVALLE", 0)
    depot = Stockage(tmp_path)
    collecte.collecter(depot, "stagefr", [fiche(rang) for rang in range(6)], 60)
    collecte.collecter(depot, "stagefr", [fiche(1)], 60)
    assert depot.lire("fonds", "stagefr")["lues"] == 6


def test_les_annonces_proches_des_personnes_sont_lues_d_abord(tmp_path, monkeypatch):
    lus = []
    monkeypatch.setattr(collecte, "completer", lambda offre: lus.append(offre["titre"]) or completer(offre))
    monkeypatch.setattr(collecte, "INTERVALLE", 0)
    monkeypatch.setattr(sens, "encoder", encoder)
    depot = Stockage(tmp_path)
    depot.ecrire("personnes", "camille", "contenu", valeur={"recherche": {"mots": ["audit interne"]}})
    lignes = [fiche(1, "Vendeur"), fiche(2, "Stage audit interne"), fiche(3, "Boulanger")]
    assert priorites.ordonner(depot, "stagefr", lignes) == 3
    collecte.collecter(depot, "stagefr", lignes, 60)
    assert lus[0] == "Stage audit interne"


def test_la_collecte_s_arrete_quand_un_site_refuse(tmp_path, monkeypatch):
    demandes = []
    monkeypatch.setattr(collecte, "completer", lambda offre: demandes.append(offre) or completer(offre))
    monkeypatch.setattr(collecte, "INTERVALLE", 0)
    collecte.collecter(Stockage(tmp_path), "stagefr", [fiche(f"{rang}/refus") for rang in range(20)], 60)
    assert len(demandes) == collecte.REFUS_MAXIMUM


def test_actualiser_renote_les_offres_et_garde_leurs_textes(site):
    personne, stockage = ajouter(site), site.app.state.stockage
    contenu = stockage.lire("personnes", personne["cle"], "contenu")
    court, avant = next(iter(contenu["analyses"].items()))
    contenu["analyses"][court] = avant | {"notes": [0, 0, 0, 0, 0]}
    stockage.ecrire("personnes", personne["cle"], "contenu", valeur=contenu)
    site.post(f"/api/admin/personnes/{personne['cle']}/actualiser", headers=ADMIN)
    apres = stockage.lire("personnes", personne["cle"], "contenu")["analyses"][court]
    assert (apres["notes"], apres["profil"]) == (avant["notes"], avant["profil"])


def test_une_offre_close_s_en_va_sauf_si_la_personne_la_suit(site):
    personne, stockage = ajouter(site), site.app.state.stockage
    contenu = stockage.lire("personnes", personne["cle"], "contenu")
    offres = [
        contenu["offres"][0] | {"id": f"offre-{rang}", "url": f"https://exemple.fr/{rang}", "titre": titre, "expire": fin} for rang, titre, fin in CLOTURES
    ]
    analyses = {offre["id"][:8]: contenu["analyses"][contenu["offres"][0]["id"][:8]] for offre in offres}
    stockage.ecrire("personnes", personne["cle"], "contenu", valeur=contenu | {"offres": offres, "analyses": analyses})
    notes.poser_note(stockage, personne["cle"], "suivi", {"offre-1": "postule"})
    espace = Espace(stockage, personne["cle"], None, 0)
    espace.retirer_closes()
    assert [offre["id"] for offre in espace.contenu["offres"]] == ["offre-1", "offre-2"]
    assert not espace.convient(offres[0]) and espace.convient(offres[2])


def test_un_nouveau_cv_juge_toutes_les_offres_de_la_meme_facon(site):
    personne, stockage = ajouter(site), site.app.state.stockage
    neuf = CV.replace("Excel", "Power BI").replace("audit", "contrôle")
    assert site.post("/api/moi/depart", files={"fichier": ("neuf.txt", neuf.encode())}, headers=entrer(personne)).status_code == 200
    espace = Espace(stockage, personne["cle"], None, 0)
    calculees = espace.analyser(espace.contenu["offres"])
    for court, analyse in espace.contenu["analyses"].items():
        assert {champ: analyse[champ] for champ in CALCULES} == {champ: calculees[court][champ] for champ in CALCULES}
        assert analyse["forces"][0] == calculees[court]["forces"][0]


def test_les_phrases_d_une_offre_connue_viennent_de_l_index(tmp_path, monkeypatch):
    monkeypatch.setattr(collecte, "INTERVALLE", 0)
    monkeypatch.setattr(collecte, "completer", completer)
    for module in (sens, notation):
        monkeypatch.setattr(module, "encoder", encoder)
    collecte.collecter(Stockage(tmp_path), "stagefr", [fiche(1), fiche(2)], 60)
    index.indexer(Stockage(tmp_path), "stagefr")
    (offre,) = index.ouvrir_annonces(tmp_path, "stagefr", ["https://exemple.fr/2"])
    prets = recherche.retrouver(tmp_path, ["stagefr"], ["stage"], {offre["url"]})
    assert list(prets) == [offre["id"]]
    assert np.allclose(prets[offre["id"]], notation.vectoriser([offre])[0], atol=0.01)


def test_l_avis_suit_la_note_quand_seul_l_intitule_est_connu():
    offre = annonces.annonce(**OFFRE)
    notions = lecture.relever(f"{offre['titre']} {offre['description']}")
    lu = {"notions": notions, "raretes": dict.fromkeys(notions, 10), "etudes": 5, "anglais": 4, "points": []}
    analyses = [notation.noter(offre | {"apercu": seul}, lu, (0.37, 0.37, 0.37), ["stage"]) for seul in (False, True)]
    assert [bareme.totaliser(analyse["notes"]) >= 75 for analyse in analyses] == [True, False]
    assert [analyse["verdict"].startswith("Très proche") for analyse in analyses] == [True, False]
