"""Personne fictive, modèle simulé et serveur de test."""

import json
import zlib
from pathlib import Path

import numpy as np
import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from serveur import annonces, api, assortiment, ecriture, notation, preparation, recits, sens, tri
from serveur.stockage import Stockage
from serveur.textes import simplifier

CV = (
    "Awa Diop\nLes Ulis | awa@exemple.fr | 06 12 34 56 78\nRecherche un stage. Anglais B2, master.\n"
    + "Audit interne de 12 processus chez Exemple, Excel et SQL. " * 8
)
OFFRE = {
    "titre": "Stage audit interne",
    "entreprise": "Banque",
    "lieu": "Paris",
    "url": "https://exemple.fr/1",
    "description": "Audit interne et cartographie des risques, Excel. " * 8,
    "plateforme": "eures",
}
LU = {
    "identite": {"nom": "Awa Diop", "lieu": "Paris", "telephone": "", "email": "awa@exemple.fr", "linkedin": ""},
    "disponibilite": {"stage": "Stage de 6 mois", "emploi": "Disponible"},
    "experiences": [{"poste": "Auditrice", "lieu": "Exemple", "dates": "2025", "lignes": ["Audit de 12 processus."]}],
    "projets": [],
    "formation": [],
    "certifications": [],
    "langues": ["Français"],
    "atouts": "",
    "competences": [{"titre": titre, "texte": "Excel"} for titre in ("Audit interne", "Données", "Risques")],
}
ORIENTATION = {
    "quete": "Stage en audit",
    "points": [{"constat": "Anglais absent", "action": "Préciser le niveau"}] * 2,
    "familles": [{"nom": nom, "profil": "J'ai audité 12 processus."} for nom in ("Audit", "Contrôle")],
    "recherche": {"contrats": ["stage"], "mots": ["audit", "risques", "contrôle", "conformité", "audit interne", "risk"], "exclus": []},
}
TEXTE = {
    "titre_cv": "Stage audit interne",
    "profil": "J'ai audité 12 processus. J'ai dirigé 400 personnes.",
    "message": "Bonjour, je vise ce stage. Awa",
}


def modele(conversations, schema):
    reponses = {
        "identite": LU,
        "quete": ORIENTATION,
        "profils": {"profils": ["J'audite."]},
        "message": TEXTE,
        "titres": {"titres": "souligne"},
        "intitules": {"intitules": ["Contrôle interne et risques"]},
        "faits": {"faits": [{"theme": "identite", "nom": "Permis", "valeur": "Permis B"}, {"theme": "autre", "nom": "Âge", "valeur": "99 ans"}]},
    }
    return [json.dumps(next(valeur for cle, valeur in reponses.items() if cle in schema["properties"])) for _ in conversations]


def encoder(textes):
    vecteurs = np.full((len(textes), 64), 0.01)
    for rang, texte in enumerate(textes):
        for mot in simplifier(texte).split():
            vecteurs[rang, zlib.crc32(mot.encode()) % 64] += 1
    return vecteurs / np.linalg.norm(vecteurs, axis=1, keepdims=True)


@pytest.fixture
def site(tmp_path, monkeypatch):
    monkeypatch.setenv("CLE_ADMIN", "cle-admin")
    monkeypatch.setenv("CLE_COFFRE", Fernet.generate_key().decode())
    monkeypatch.setattr(preparation, "interroger", lambda fonctions, recherche: [annonces.annonce(**OFFRE)])
    monkeypatch.setattr(tri, "comparer", lambda textes, references: encoder(textes) @ encoder(references).T)
    monkeypatch.setattr(preparation, "moyenne", lambda: 0)
    for module in (sens, notation, assortiment):
        monkeypatch.setattr(module, "encoder", encoder)
    pages = tmp_path / "pages"
    (pages / "assets").mkdir(parents=True)
    Path(pages / "index.html").write_text("page")
    stockage = Stockage(tmp_path / "donnees")
    travaux = {
        "lancer": lambda cle, collee=None: preparation.preparer(stockage, cle, modele, 10, collee),
        "ranger": lambda cle: recits.ranger(stockage, cle, modele),
        "transcrire": lambda octets: f"{len(octets)} octets entendus",
        "rediger": lambda cle, identifiant: ecriture.ecrire_demandee(stockage, cle, modele, identifiant),
    }
    return TestClient(api.creer(stockage, pages, lambda _: modele, agent="https://agent.exemple", **travaux))
