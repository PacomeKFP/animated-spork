"""Notes d'une personne : ses retouches, partagées entre ses appareils et ses agents. La plus récente l'emporte."""

import json
import time


def lister_notes(stockage, cle):
    return {nom: stockage.lire("personnes", cle, "notes", nom) for nom in stockage.lister("personnes", cle, "notes")}


def lire_note(stockage, cle, nom):
    note = stockage.lire("personnes", cle, "notes", nom)
    return json.loads(note["json"]) if note else None


def poser_note(stockage, cle, nom, valeur, **marque):
    """Une valeur absente efface la note partout, y compris sur les appareils qui en gardent une copie."""
    note = {"json": json.dumps(valeur, ensure_ascii=False), "date": int(time.time() * 1000)}
    stockage.ecrire("personnes", cle, "notes", nom, valeur=note | marque)
