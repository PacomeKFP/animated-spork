"""Fonds des annonces complètes : un fichier par site, avec les notions relevées dans chaque texte."""

import json
import shutil
import sqlite3
import tempfile
import time
import zlib
from pathlib import Path

from serveur.annonces import contrat_de
from serveur.lecture import relever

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
