"""Clé d'un agent : elle ouvre l'espace d'une seule personne, qui peut la retirer à tout moment."""

import hashlib
import secrets
import time

FRAICHEUR = 300


def resumer(recue):
    return hashlib.sha256(recue.encode()).hexdigest()


def creer(stockage, cle):
    """Nouvelle clé, montrée une seule fois : le serveur n'en garde que l'empreinte."""
    nouvelle = f"cand_{secrets.token_urlsafe(24)}"
    stockage.ecrire("personnes", cle, "agent", valeur={"empreinte": resumer(nouvelle), "cree": time.time(), "vu": 0})
    return nouvelle


def retirer(stockage, cle):
    stockage.supprimer("personnes", cle, "agent")


def montrer(stockage, cle):
    agent = stockage.lire("personnes", cle, "agent")
    return agent and {"cree": agent["cree"], "vu": agent["vu"]}


def reconnaitre(stockage, recue):
    """Personne dont la clé ouvre l'espace, et date de ce passage."""
    empreinte = resumer(recue)
    for cle in stockage.lister("personnes"):
        agent = stockage.lire("personnes", cle, "agent")
        if agent and secrets.compare_digest(agent["empreinte"], empreinte):
            if time.time() - agent["vu"] > FRAICHEUR:
                stockage.ecrire("personnes", cle, "agent", valeur=agent | {"vu": time.time()})
            return cle
    return None
