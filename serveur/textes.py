"""Lecture des CV et nettoyage des textes."""

import html
import io
import re
import unicodedata
import zipfile

from pypdf import PdfReader

BALISES = [(r"<h\d[^>]*>", "\n## "), (r"<li[^>]*>", "\n- "), (r"</?(p|div|ul|ol|br|h\d)[^>]*>", "\n"), (r"<[^>]+>", "")]
NOMBRE = re.compile(r"\d+")


def depuis_html(contenu):
    for motif, remplacement in BALISES:
        contenu = re.sub(motif, remplacement, contenu, flags=re.I)
    lignes = (re.sub(r"[ \t\xa0]+", " ", ligne).strip() for ligne in html.unescape(contenu).split("\n"))
    return "\n".join(ligne for ligne in lignes if ligne.strip("#- "))


def lire_pdf(octets):
    return "\n".join(page.extract_text() or "" for page in PdfReader(io.BytesIO(octets)).pages)


def lire_docx(octets):
    with zipfile.ZipFile(io.BytesIO(octets)) as archive:
        contenu = archive.read("word/document.xml").decode("utf-8")
    return depuis_html(re.sub(r"</w:p>|<w:br/>", "<br>", contenu))


LECTEURS = {"pdf": lire_pdf, "docx": lire_docx, "txt": lambda octets: octets.decode("utf-8", "replace")}


def lire_cv(nom, octets):
    lecteur = LECTEURS.get(nom.lower().rsplit(".", 1)[-1])
    if not lecteur:
        raise ValueError("Format non pris en charge : utiliser un PDF, un DOCX ou un TXT.")
    texte = lecteur(octets).strip()
    if len(texte) < 200:
        raise ValueError("Aucun texte lisible : ce CV est sans doute une image scannée.")
    return texte


def simplifier(texte):
    sans_accent = unicodedata.normalize("NFD", texte).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", " ", sans_accent.lower()).strip()


def contient(texte, mot, exact=False):
    cherche = simplifier(mot)
    fin = " " if exact or len(cherche) < 5 else ""
    return bool(cherche) and f" {cherche}{fin}" in f" {simplifier(texte)} "


def fidele(texte, *references):
    connus = set(NOMBRE.findall(" ".join(references)))
    return set(NOMBRE.findall(texte)) <= connus


def appuye(texte, reference, seuil=0.6):
    racines = [mot[:5] for mot in simplifier(texte).split() if len(mot) > 4]
    connues = {mot[:5] for mot in simplifier(reference).split()}
    return sum(racine in connues for racine in racines) >= seuil * len(racines)


def sobre(texte):
    return re.sub(r"\s+[—–]\s+", ", ", re.sub(r"\*+", "", texte)).strip()


def raccourcir(texte, maximum):
    phrases = re.split(r"(?<=[.?!]) ", texte)
    while len(phrases) > 2 and len(" ".join(phrases)) > maximum:
        phrases.pop(-2)
    return " ".join(phrases)
