"""Outils d'un agent sur les personnes à qui écrire."""

from typing import Annotated, Literal

from mcp.server.mcpserver.exceptions import ToolError
from pydantic import Field

from serveur import contacts
from serveur.agent.moi import MOI, Identifiant
from serveur.annuaire import Sature
from serveur.rapprochement import Refus, relier


def presenter_contacts(liste):
    champs = ("nom", "role", "preuve", "courriel", "lien", "publication")
    lignes = [" | ".join(contact[champ] for champ in champs if contact.get(champ)) for contact in liste]
    return [f"- {ligne}{' (adresse supposée, à vérifier)' if contact.get('suppose') else ''}" for ligne, contact in zip(lignes, liste, strict=True)]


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
