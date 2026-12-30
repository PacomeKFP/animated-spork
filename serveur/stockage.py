"""Fichiers JSON de chaque personne, isolés dans un dossier par clé."""

import json
import re
import shutil
import threading
import time
from pathlib import Path

ESSAIS = 6
PAUSE = 0.2
CLE_VALIDE = re.compile(r"[\w-]{1,80}")


class CleInvalide(ValueError):
    pass


class Stockage:
    def __init__(self, racine, valider=lambda: None, recharger=lambda: None):
        self.racine = Path(racine)
        self.valider, self.recharger = valider, recharger
        self.verrou = threading.RLock()

    def chemin(self, *morceaux):
        if not all(CLE_VALIDE.fullmatch(morceau) for morceau in morceaux):
            raise CleInvalide("Clé invalide")
        return self.racine.joinpath(*morceaux).with_suffix(".json")

    def lire(self, *morceaux, defaut=None):
        with self.verrou:
            chemin = self.chemin(*morceaux)
            for essai in range(ESSAIS):
                try:
                    return json.loads(chemin.read_text(encoding="utf-8")) if chemin.exists() else defaut
                except (json.JSONDecodeError, OSError):
                    if essai == ESSAIS - 1:
                        raise
                    time.sleep(PAUSE * (essai + 1))
                    self.recharger()

    def ecrire(self, *morceaux, valeur):
        with self.verrou:
            chemin = self.chemin(*morceaux)
            chemin.parent.mkdir(parents=True, exist_ok=True)
            provisoire = chemin.with_suffix(".tmp")
            provisoire.write_text(json.dumps(valeur, ensure_ascii=False), encoding="utf-8")
            provisoire.replace(chemin)
            self.valider()

    def actualiser(self):
        with self.verrou:
            self.recharger()

    def lister(self, *morceaux):
        with self.verrou:
            dossier = self.chemin(*morceaux).with_suffix("")
            return (
                sorted(entree.stem for entree in dossier.iterdir() if entree.suffix != ".tmp" and CLE_VALIDE.fullmatch(entree.stem)) if dossier.exists() else []
            )

    def supprimer(self, *morceaux):
        with self.verrou:
            self.chemin(*morceaux).unlink(missing_ok=True)
            shutil.rmtree(self.chemin(*morceaux).with_suffix(""), ignore_errors=True)
            self.valider()
