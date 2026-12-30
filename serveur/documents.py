"""Un CV sous forme de document, comme dans l'éditeur : rubriques, étapes et lignes."""

import re

BALISE = re.compile(r"</?[abceikmnpsu](?: [^<>]*)?>|\u00ad")
SAVOIRS = re.compile(r"comp[ée]tence|skill|savoir|outil|logiciel|technolog", re.I)
FAITS = re.compile(r"exp[ée]rience|projet|project|r[ée]alisation|stage|mission", re.I)
NUE = "\t"
VIERGE = {"titre": "", "lieu": "", "dates": "", "lignes": []}


def epurer(texte):
    return BALISE.sub("", texte).replace("\u2028", " ").strip()


def creer_section(cle, titre, forme, place, contenus):
    elements = [VIERGE | {"id": f"{cle}-{rang}"} | contenu for rang, contenu in enumerate(contenus)]
    return {"id": cle, "titre": titre, "forme": forme, "place": place, "visible": True, "elements": elements}


def composer(cv, contrats):
    """Premier CV d'une personne qui n'en a pas importé : tout ce que ses textes disent, dans l'ordre habituel."""
    metier, identite = next(iter(cv["familles"].values())), cv["identite"]
    experiences = [{"titre": etape["poste"], **{nom: etape[nom] for nom in ("lieu", "dates", "lignes")}} for etape in cv["experiences"]]
    competences = [{"titre": groupe["titre"], "lignes": [groupe["texte"]]} for groupe in cv["competences"].values()]
    sections = [
        creer_section("profil", "Profil", "texte", "corps", [{"lignes": [metier.get("profil", "")]}]),
        creer_section("experiences", "Expériences professionnelles", "parcours", "corps", experiences),
        creer_section("projets", "Projets", "parcours", "corps", cv["projets"]),
        creer_section("formation", "Formation", "parcours", "corps", cv["formation"]),
        creer_section("competences", "Compétences", "notions", "cote", competences),
        *(creer_section(nom, nom.capitalize(), "texte", "cote", [{"lignes": cv[nom]}]) for nom in ("certifications", "langues")),
        creer_section("atouts", "Atouts", "texte", "cote", [{"lignes": [cv["atouts"]]}]),
    ]
    entete = {
        "titre": metier["nom"],
        "nom": identite["nom"],
        "disponibilite": cv["disponibilite"]["stage" if "stage" in contrats else "emploi"],
        "disponibilites": cv["disponibilite"],
        "coordonnees": [identite[nom] for nom in ("lieu", "telephone", "email", "linkedin")],
        "photo": "",
    }
    return {"entete": entete, "sections": [section for section in sections if any(lister_textes(section))], "style": {}}


def lister_textes(section):
    return [epurer(ligne) for element in section["elements"] for ligne in [element["titre"], *element["lignes"]] if ligne]


def lister_puces(element):
    return [ligne for ligne in element["lignes"] if not ligne.startswith(NUE)]


def reperer(document):
    """Textes que l'on peut changer d'ordre selon l'offre : réalisations d'une même étape, groupes de compétences."""
    groupes = {}
    for section in document["sections"]:
        savoirs = SAVOIRS.search(epurer(section["titre"]))
        if savoirs and len(section["elements"]) > 1:
            groupes[section["id"]] = [epurer(" ".join([element["titre"], *element["lignes"]])) for element in section["elements"]]
        elif savoirs or FAITS.search(epurer(section["titre"])):
            groupes |= {f"{section['id']}.{element['id']}": [epurer(ligne) for ligne in lister_puces(element)] for element in section["elements"]}
    return {cle: textes for cle, textes in groupes.items() if len(textes) > 1}


def lister_faits(document):
    lignes = [epurer(ligne) for section in document["sections"] if FAITS.search(section["titre"]) for etape in section["elements"] for ligne in etape["lignes"]]
    return [ligne for ligne in lignes if ligne]


def ranger(liste, ordre):
    return [liste[rang] for rang in ordre] if ordre and sorted(ordre) == list(range(len(liste))) else liste


def choisir_disponibilite(entete, offre):
    connues = entete.get("disponibilites") or {}
    nature = "stage" if re.search("stage", offre.get("contrat") or "stage", re.I) else "emploi"
    return connues[nature] if entete["disponibilite"] in connues.values() else entete["disponibilite"]


def adapter(document, offre):
    """CV d'une offre : le CV de base avec son intitulé, son profil et l'ordre de ses lignes. Même règle que `lib/adapter.ts`."""
    ordre = offre.get("ordre") or {}
    ecrit = offre.get("redige") or not document.get("propre")
    titre, profil = (offre.get("titre_cv"), offre.get("profil")) if ecrit else ("", "")

    def ordonner(section, element):
        puces = iter(ranger(lister_puces(element), ordre.get(f"{section['id']}.{element['id']}")))
        return element | {"lignes": [ligne if ligne.startswith(NUE) else next(puces) for ligne in element["lignes"]]}

    def reprendre(section):
        if section["id"] == "profil" and profil and section["elements"]:
            return section | {"elements": [section["elements"][0] | {"lignes": [profil]}, *section["elements"][1:]]}
        return section | {"elements": [ordonner(section, element) for element in ranger(section["elements"], ordre.get(section["id"]))]}

    entete = document["entete"] | {"disponibilite": choisir_disponibilite(document["entete"], offre)} | ({"titre": titre} if titre else {})
    return document | {"entete": entete, "sections": [reprendre(section) for section in document["sections"]]}
