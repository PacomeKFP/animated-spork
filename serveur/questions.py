"""Questions de formulaires auxquelles seule la personne peut répondre. Sa réponse rejoint son parcours."""

import hashlib
import time

from serveur import recits
from serveur.textes import simplifier


def poser(stockage, cle, question, offre):
    """La même question n'est posée qu'une fois, même par deux formulaires."""
    identifiant = hashlib.sha256(simplifier(question).encode()).hexdigest()[:12]
    stockage.ecrire("personnes", cle, "questions", identifiant, valeur={"question": question, "offre": offre, "date": int(time.time() * 1000)})


def lister(stockage, cle):
    lues = [{"id": identifiant} | stockage.lire("personnes", cle, "questions", identifiant) for identifiant in stockage.lister("personnes", cle, "questions")]
    return sorted(lues, key=lambda question: question["date"])


def repondre(stockage, cle, identifiant, reponse):
    question = stockage.lire("personnes", cle, "questions", identifiant)
    if not question:
        return False
    fait = {"theme": "autre", "nom": question["question"][:80], "valeur": reponse}
    recits.ajouter(stockage, cle, f"{question['question']}\n{reponse}", faits=[fait])
    oublier(stockage, cle, identifiant)
    return True


def oublier(stockage, cle, identifiant):
    stockage.supprimer("personnes", cle, "questions", identifiant)
