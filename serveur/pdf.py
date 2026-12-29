"""Lecture d'un PDF : texte dans l'ordre de lecture, dates rattachées à la ligne qui leur fait face."""

import io
import re
import unicodedata

from pypdf import PdfReader

MOIS = r"(?:janv|févr?|fevr?|mars|avr|mai|juin|juil|août|aout|sept?|oct|nov|déc|dec|jan|feb|mar|apr|may|jun|jul|aug)[a-zéû]*\.?"
BORNE = rf"(?:(?:{MOIS}|\d{{1,2}}/)?\s*(?:19|20)\d{{2}}|{MOIS}|aujourd'hui|présent|present|en cours|today|now)"
DATE = re.compile(rf"(?:depuis |dès |since )?{BORNE}(?:\s*(?:-|–|—|à|au|/|to)\s*{BORNE})?", re.I)
LIGATURES = re.compile("[\ufb00-\ufb06]")


def est_date(texte):
    return bool(DATE.fullmatch(texte)) and any(signe.isdigit() for signe in texte)


def apparier(disposition):
    for ligne in disposition.splitlines():
        morceaux = re.split(r"\s{3,}", ligne.strip())
        for gauche, droite in zip(morceaux, morceaux[1:], strict=False):
            if est_date(gauche) != est_date(droite):
                yield (droite, gauche) if est_date(gauche) else (gauche, droite)


def rattacher(texte, disposition):
    lignes = [ligne.strip() for ligne in texte.splitlines()]
    for titre, date in apparier(disposition):
        if titre in lignes and date in lignes:
            lignes.remove(date)
            lignes[lignes.index(titre)] = f"{titre}, {date}"
    return "\n".join(lignes)


def lire_page(page):
    texte = page.extract_text() or ""
    try:
        disposition = page.extract_text(extraction_mode="layout")
    except Exception:
        return texte
    return rattacher(texte, disposition)


def lire_pdf(octets):
    texte = "\n".join(lire_page(page) for page in PdfReader(io.BytesIO(octets)).pages)
    return LIGATURES.sub(lambda trouve: unicodedata.normalize("NFKC", trouve.group()), texte)
