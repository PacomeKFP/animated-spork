"""Vérifications des règles de lecture, de lieu et de tri."""

import pytest

from serveur import annonces, criteres, intitules, lecture, lieux, pdf, stockage, tri


@pytest.mark.parametrize(
    ("lieu", "departement"),
    [
        ("Les Ulis", "91"),
        ("Paris 15e", "75"),
        ("Saint-Herblain", "44"),
        ("Nantes, Pays de la Loire, Loire-Atlantique", "44"),
        ("Toulouse, 31000", "31"),
        ("Remote", ""),
    ],
)
def test_un_lieu_donne_son_departement(lieu, departement):
    trouve = lieux.situer(lieu)
    assert (trouve["departement"] if trouve else "") == departement


def test_un_cv_se_lit_sans_modele():
    lu = lecture.lire("Awa Diop\nLes Ulis | awa@exemple.fr | +33 6 12 34 56 78\nMaster. Anglais : courant (C1). Power BI et C#.")
    assert (lu["identite"]["email"], lu["identite"]["telephone"]) == ("awa@exemple.fr", "+33 6 12 34 56 78")
    assert (lu["etudes"], lu["anglais"], "Power BI" in lu["notions"]) == (5, 4, True)


@pytest.mark.parametrize(
    ("titre", "nature"), [("Stage audit H/F", "stage"), ("Alternant data", "alternance"), ("Gestionnaire de stages", "stage"), ("Auditeur", "emploi")]
)
def test_la_nature_se_lit_dans_l_intitule(titre, nature):
    assert tri.nature(titre) == nature


def test_les_doublons_entre_plateformes_se_reconnaissent():
    paires = [
        annonces.annonce(url, titre, "Banque", "Paris")
        for url, titre in (("https://a.fr", "Stage - Auditeur interne H/F"), ("https://b.fr", "Auditeur interne (stage)"))
    ]
    assert tri.signature(paires[0]) == tri.signature(paires[1])


def test_l_anglais_exige_baisse_la_note():
    assert criteres.noter_anglais("anglais courant exige", 2)[0] < criteres.noter_anglais("anglais courant exige", 4)[0] == 4


def test_une_page_d_offre_se_lit(monkeypatch):
    page = """<script type="application/ld+json">{"@type": "JobPosting", "title": "Stage audit", "employmentType": "INTERN", "description": "<p>Audit</p>",
    "hiringOrganization": {"name": "Banque"}, "jobLocation": {"address": {"addressLocality": "Lyon", "postalCode": "69003"}}}</script>"""
    monkeypatch.setattr(annonces, "obtenir", lambda url: type("Page", (), {"text": page}))
    offre = annonces.lire_page("https://a.fr", "Essai")
    assert (offre["departement"], offre["description"], annonces.contrat_de(offre)) == ("69", "Audit", "stage")


@pytest.mark.parametrize(
    ("objectif", "nombre"),
    [("Stage en analyse de données, Lyon ou Paris", 2), ("Stage en audit, Île-de-France, dès mars", 1), ("CDI à Aix-en-Provence ou La Rochelle", 2), ("", 0)],
)
def test_les_lieux_voulus_se_lisent_dans_la_recherche(objectif, nombre):
    assert len(lecture.zones("", objectif)) == nombre


def test_la_ville_se_lit_au_milieu_des_icones():
    entete = "Awa Diop\n/phone 06 12 34 56 78 ✉ awa@exemple.fr /map-marker-alt Villetaneuse (93)"
    assert lecture.lire(entete)["identite"]["lieu"] == "Villetaneuse, Seine-Saint-Denis (93)"


def test_les_lieux_voulus_se_lisent_aussi_dans_un_recit():
    recit = "J'ai fait un stage à Grenoble. Je cherche un stage de six mois à Lyon ou à Paris, pourquoi pas chez Orange."
    assert len(lecture.lire(recit)["points"]) == 2
    assert len(lecture.lire(recit, "Un stage à Nantes")["points"]) == 1


@pytest.mark.parametrize(
    ("titre", "attendu"),
    [
        ("Stage data analyst H/F", "Data analyst"),
        ("STAGE - Cyber et Gestion des risques - Défense - H/F", "Audit interne"),
        ("Stagiaire Auditeur (F/H)", "Auditeur"),
    ],
)
def test_le_titre_du_cv_ne_recopie_pas_une_longue_annonce(titre, attendu):
    assert intitules.intituler(titre, "Audit interne") == attendu


@pytest.mark.parametrize("propose", ["Stage en audit", "Audit - Contrôle", "Consultant cybersécurité gouvernance risques conformité défense", "Audit (H/F)"])
def test_un_intitule_lourd_est_refuse(propose):
    assert not intitules.est_propre(propose, "Auditeur")


def test_une_lecture_tombee_pendant_une_ecriture_recommence(tmp_path):
    fichier = tmp_path / "ia.json"
    fichier.write_text('{"a":')
    depot = stockage.Stockage(tmp_path, recharger=lambda: fichier.write_text('{"a": 1}'))
    assert depot.lire("ia") == {"a": 1}


def test_les_dates_detachees_retrouvent_leur_ligne():
    texte = "mai - août 2026\n2024 - 2026\nExpériences\nAnalyste\nTuteur\nProjets en 2025"
    disposition = "Compétences      Expériences\nPython      Analyste            mai - août 2026\nSQL    2024 - 2026     Tuteur\nProjets en 2025"
    assert pdf.rattacher(texte, disposition) == "Expériences\nAnalyste, mai - août 2026\nTuteur, 2024 - 2026\nProjets en 2025"


@pytest.mark.parametrize(
    ("texte", "attendu"),
    [("sept. 2023 – aujourd'hui", True), ("2024", True), ("01/2024 - 06/2024", True), ("en cours", False), ("mai", False), ("Master 2024", False)],
)
def test_une_date_seule_est_reconnue(texte, attendu):
    assert pdf.est_date(texte) == attendu
