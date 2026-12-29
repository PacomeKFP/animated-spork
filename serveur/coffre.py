"""Chiffrement des clés d'API et vérification des jetons."""

import hmac
import os
import secrets

from cryptography.fernet import Fernet


def coffre():
    return Fernet(os.environ["CLE_COFFRE"])


def chiffrer(texte):
    return coffre().encrypt(texte.encode()).decode() if texte else ""


def dechiffrer(texte):
    return coffre().decrypt(texte.encode()).decode() if texte else ""


def est_admin(jeton):
    return hmac.compare_digest(jeton.encode(), os.environ["CLE_ADMIN"].encode())


def nouveau_jeton():
    return secrets.token_urlsafe(24)
