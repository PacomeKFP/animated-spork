"""Fonds des annonces complètes : un fichier par site, cherché par contrat et par notions."""

import json
import shutil
import sqlite3
import tempfile
import time
import zlib
from contextlib import closing
from math import log
from pathlib import Path

from serveur.annonces import contrat_de
from serveur.lecture import relever
from serveur.textes import simplifier

TABLES = (
    "create table if not exists reperes (url text primary key, titre text, nature text, notions text)",
    "create table if not exists annonces (url text primary key, offre blob)",
)


class Fonds:
    def __init__(self, stockage, cle):
        self.stockage, self.cle = stockage, cle
        self.depot = stockage.racine / "fonds" / f"{cle}.db"
        self.travail = Path(tempfile.gettempdir()) / f"fonds-{cle}.db"
        self.travail.unlink(missing_ok=True)
        if self.depot.exists():
            shutil.copy(self.depot, self.travail)
        self.base = sqlite3.connect(self.travail)
        for table in TABLES:
            self.base.execute(table)

    def connues(self):
        return {url for (url,) in self.base.execute("select url from reperes")}

    def retirer(self, urls):
        for table in ("reperes", "annonces"):
            self.base.executemany(f"delete from {table} where url = ?", [(url,) for url in urls])

    def ranger(self, url, offre=None):
        lue = offre and len(offre["description"]) > 200
        repere = (offre["titre"], contrat_de(offre), json.dumps(relever(f"{offre['titre']} {offre['description']}"))) if lue else ("", "", "{}")
        self.base.execute("insert or replace into reperes values (?, ?, ?, ?)", (url, *repere))
        if lue:
            self.base.execute("insert or replace into annonces values (?, ?)", (url, zlib.compress(json.dumps(offre).encode())))

    def deposer(self, attente):
        self.base.commit()
        lues = self.base.execute("select count(*) from annonces").fetchone()[0]
        self.depot.parent.mkdir(parents=True, exist_ok=True)
        provisoire = self.depot.with_suffix(".tmp")
        shutil.copy(self.travail, provisoire)
        provisoire.replace(self.depot)
        self.stockage.ecrire("fonds", self.cle, valeur={"lues": lues, "attente": attente, "date": time.time()})


def lire_reperes(chemin, contrats):
    with closing(sqlite3.connect(f"file:{chemin}?mode=ro&immutable=1", uri=True)) as base:
        lignes = base.execute(f"select url, titre, notions from reperes where nature in ({','.join('?' * len(contrats))})", list(contrats))
        return [(chemin, url, titre, json.loads(notions)) for url, titre, notions in lignes]


def ouvrir_annonces(choisies):
    for chemin in {chemin for chemin, *_ in choisies}:
        with closing(sqlite3.connect(f"file:{chemin}?mode=ro&immutable=1", uri=True)) as base:
            for _, url, *_ in (choisie for choisie in choisies if choisie[0] == chemin):
                yield json.loads(zlib.decompress(base.execute("select offre from annonces where url = ?", (url,)).fetchone()[0]))


def proposer(racine, cles, recherche, connues, maximum):
    """Annonces dont le texte complet partage le plus de notions rares avec le CV, ou dont l'intitulé est recherché."""
    chemins = [chemin for cle in cles if (chemin := racine / "fonds" / f"{cle}.db").exists()]
    reperes = [repere for chemin in chemins for repere in lire_reperes(chemin, recherche["contrats"])]
    vues = {nom: sum(nom in notions for *_, notions in reperes) for nom in connues}
    rarete = {nom: log(len(reperes) / nombre) for nom, nombre in vues.items() if nombre}
    termes = [set(simplifier(mot).split()) for mot in recherche["mots"] if simplifier(mot)]

    def peser(repere):
        *_, titre, notions = repere
        mots = set(simplifier(titre).split())
        part = sum(rarete[nom] for nom in notions if nom in rarete) / (len(notions) + 2)
        return part + sum(0.4 * len(terme) for terme in termes if terme <= mots)

    return list(ouvrir_annonces(sorted(reperes, key=peser, reverse=True)[:maximum]))
