"""Outils d'un agent sur les offres et leurs contacts."""

from typing import Annotated, Literal

from mcp.server.mcpserver.exceptions import ToolError
from pydantic import Field

from serveur import contacts, rythme
from serveur.agent.moi import MOI, STATUTS
from serveur.annonces import nommer_contrat
from serveur.annuaire import Sature
from serveur.bareme import totaliser
from serveur.demandes import Annonce
from serveur.personnes import attendre
from serveur.rapprochement import Refus, relier
from serveur.textes import contient

Statut = Literal["etudier", "preparer", "postule", "ecarte"]
Identifiant = Annotated[str, Field(description="Identifiant donné par lister_offres")]
DETAILS = {"debut": "Début", "salaire": "Salaire", "teletravail": "Télétravail", "expire": "Clôture", "source": "Vue sur", "url": "Lien pour postuler"}


def resumer(moi, offre):
    morceaux = [offre["titre"], offre["entreprise"], offre["lieu"], nommer_contrat(offre), offre["expire"] and f"clôture {offre['expire']}"]
    morceaux += [offre["simplifiee"] and "candidature simplifiée", STATUTS[moi.statut(offre)]]
    return " | ".join([offre["id"][:8], f"{round(totaliser(offre['notes']))}/100", *filter(None, morceaux)])


def lister_offres(
    statut: Literal["toutes", "etudier", "preparer", "postule", "ecarte"] = "toutes",
    mots: Annotated[str, Field(description="Garde les offres qui contiennent tous ces mots")] = "",
    nombre: Annotated[int, Field(ge=1, le=100)] = 20,
    page: Annotated[int, Field(ge=1)] = 1,
) -> str:
    """Offres retenues pour la personne, de la plus proche à la plus éloignée de son parcours, avec leur identifiant, leur affinité et leur statut."""
    moi = MOI.get()
    retenues = [
        offre
        for offre in moi.offres()
        if statut in ("toutes", moi.statut(offre))
        and all(contient(f"{offre['titre']} {offre['entreprise']} {offre['lieu']} {offre['description']}", mot) for mot in mots.split())
    ]
    retenues.sort(key=lambda offre: -totaliser(offre["notes"]))
    debut = (page - 1) * nombre
    lignes = [resumer(moi, offre) for offre in retenues[debut : debut + nombre]]
    return "\n".join([f"{len(retenues)} offres, page {page} sur {max(1, -(-len(retenues) // nombre))}", *lignes])


def presenter_contacts(liste):
    champs = ("nom", "role", "preuve", "courriel", "lien", "publication")
    lignes = [" | ".join(contact[champ] for champ in champs if contact.get(champ)) for contact in liste]
    return [f"- {ligne}{' (adresse supposée, à vérifier)' if contact.get('suppose') else ''}" for ligne, contact in zip(lignes, liste, strict=True)]


def lire_offre(offre: Identifiant) -> str:
    """Une offre en entier : annonce, lien pour postuler, points forts, points à vérifier, contacts connus et message d'approche proposé."""
    moi = MOI.get()
    choisie = moi.offre(offre)
    connus = contacts.lister(moi.stockage, moi.cle, choisie)["liste"]
    lignes = [
        resumer(moi, choisie),
        *(f"{nom} : {choisie[champ]}" for champ, nom in DETAILS.items() if choisie.get(champ)),
        f"Avis : {choisie['verdict']}",
        f"Points forts : {' ; '.join(choisie['forces'])}",
        f"À vérifier : {' ; '.join(choisie['vigilance'])}",
        f"Mots de l'annonce absents du CV : {', '.join(choisie['absents'])}",
        f"Message proposé : {choisie['message']}",
        *(["Contacts :", *presenter_contacts(connus)] if connus else ["Contacts : aucun pour le moment, voir chercher_contacts"]),
        "",
        choisie["description"],
    ]
    return "\n".join(lignes)


def suivre_offre(offre: Identifiant, statut: Statut) -> str:
    """Change le statut d'une offre. « postule » seulement quand la candidature est vraiment partie, avec l'accord de la personne."""
    moi = MOI.get()
    choisie = moi.offre(offre)
    moi.suivre(choisie, statut)
    return f"{choisie['titre']}, {choisie['entreprise']} : {STATUTS[statut]}."


def chercher_contacts(offre: Identifiant) -> str:
    """Personnes à qui écrire, trouvées sur le web et gardées seulement si elles travaillent dans l'entreprise, près du poste. Dure jusqu'à 30 secondes."""
    moi = MOI.get()
    choisie = moi.offre(offre)
    if not contacts.lire(moi.stockage, moi.cle, choisie["id"][:8])["date"]:
        if not contacts.permis(moi.stockage, moi.cle):
            raise ToolError("Trop de recherches aujourd'hui, reprends demain.")
        try:
            contacts.reperer(moi.stockage, moi.cle, choisie)
        except Sature as erreur:
            raise ToolError(str(erreur)) from erreur
    return "\n".join(presenter_contacts(contacts.lister(moi.stockage, moi.cle, choisie)["liste"])) or "Aucune personne vérifiée pour cette offre."


def proposer_contact(
    offre: Identifiant,
    nom: str,
    poste: str,
    entreprise: Annotated[str, Field(description="Employeur actuel de la personne")],
    ville: Annotated[str, Field(description="Ville où elle travaille, avec le pays hors de France")],
    lien: Annotated[str, Field(description="Page publique qui le montre")],
    genre: Literal["recrutement", "equipe"] = "recrutement",
) -> str:
    """Ajoute une personne trouvée par l'agent. Refusée si elle n'est pas en poste dans l'entreprise, à moins de 50 km de l'offre."""
    moi = MOI.get()
    choisie = moi.offre(offre)
    profil = {"nom": nom, "titre": poste, "lieu": ville, "lien": lien, "postes": [{"titre": poste, "entreprise": entreprise, "lieu": ville}]}
    try:
        contact = relier(choisie, profil, genre)
    except Refus as raison:
        raise ToolError(f"Contact refusé : {raison}.") from raison
    contacts.completer(moi.stockage, moi.cle, choisie["id"][:8], [contact])
    return f"Contact ajouté. {contact['preuve']}."


def proposer_offre(annonce: Annonce) -> str:
    """Ajoute une offre vue ailleurs, par exemple sur un site où la personne est connectée. Elle est comparée au parcours en quelques minutes."""
    moi = MOI.get()
    if not moi.contenu or not rythme.disponible(moi.stockage, moi.cle):
        raise ToolError("Une recherche est en cours. Réessaie quand elle sera finie.")
    attendre(moi.stockage, moi.cle)
    moi.travaux["lancer"](moi.cle, annonce.model_dump())
    return "Offre reçue. Elle apparaîtra dans lister_offres dans quelques minutes."
