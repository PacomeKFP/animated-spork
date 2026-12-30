"""Chiffrement des clés d'API, liens temporaires et vérification des jetons."""

import hmac
import json
import os
import secrets

from cryptography.fernet import Fernet, InvalidToken


def coffre():
    return Fernet(os.environ["CLE_COFFRE"])


def chiffrer(texte):
    return coffre().encrypt(texte.encode()).decode() if texte else ""


def dechiffrer(texte):
    return coffre().decrypt(texte.encode()).decode() if texte else ""


def sceller(valeur):
    """Valeur cachée dans un lien, illisible et infalsifiable."""
    return chiffrer(json.dumps(valeur))


def desceller(jeton, duree):
    try:
        return json.loads(coffre().decrypt(jeton.encode(), ttl=duree))
    except InvalidToken:
        return None


def est_admin(jeton):
    return hmac.compare_digest(jeton.encode(), os.environ["CLE_ADMIN"].encode())


def nouveau_jeton():
    return secrets.token_urlsafe(24)
