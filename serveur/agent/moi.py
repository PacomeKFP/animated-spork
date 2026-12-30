"""La personne pour qui un agent travaille, le temps d'une demande."""

from contextvars import ContextVar
from functools import cached_property
from typing import Annotated

from mcp.server.mcpserver.exceptions import ToolError
from pydantic import Field

from serveur.notes import lire_note, poser_note
from serveur.principal import PRINCIPAL, lire_cv_offre, lire_principal
from serveur.recits import rassembler
from serveur.taches import fusionner

MOI = ContextVar("moi")
Identifiant = Annotated[str, Field(description="Identifiant donné par lister_offres")]
STATUTS = {"etudier": "à étudier", "preparer": "en préparation", "postule": "postulée", "ecarte": "écartée"}


class Moi:
    def __init__(self, stockage, cle, adresse, travaux):
        self.stockage, self.cle, self.adresse, self.travaux = stockage, cle, adresse, travaux

    @cached_property
    def contenu(self):
        contenu = self.stockage.lire("personnes", self.cle, "contenu")
        if not contenu:
            raise ToolError("L'espace se prépare encore. Réessaie dans quelques minutes.")
        return fusionner(self.stockage, self.cle, contenu)

    @cached_property
    def suivi(self):
        return lire_note(self.stockage, self.cle, "suivi") or {}

    def statut(self, offre):
        return self.suivi.get(offre["id"], "etudier")

    def suivre(self, offre, statut):
        poser_note(self.stockage, self.cle, "suivi", self.suivi | {offre["id"]: statut})

    def offres(self):
        return [offre | self.contenu["analyses"][offre["id"][:8]] for offre in self.contenu["offres"] if offre["id"][:8] in self.contenu["analyses"]]

    def offre(self, identifiant):
        trouvees = [offre for offre in self.offres() if len(identifiant) >= 8 and offre["id"].startswith(identifiant)]
        if not trouvees:
            raise ToolError("Offre inconnue. Reprends l'identifiant donné par lister_offres.")
        return trouvees[0]

    @cached_property
    def principal(self):
        return lire_principal(self.stockage, self.cle, self.stockage.lire("personnes", self.cle, "contenu"))

    def cv(self, identifiant):
        """Note, document et nom d'usage : le CV d'une offre, ou le CV principal sans offre."""
        if not self.principal:
            raise ToolError("Cette personne n'a pas encore de CV.")
        if not identifiant:
            return PRINCIPAL, self.principal, "CV principal"
        offre = self.offre(identifiant)
        return f"cv-{offre['id']}", lire_cv_offre(self.stockage, self.cle, self.contenu, offre["id"]), offre["entreprise"]

    def sources(self):
        """Tout ce que la personne a écrit ou dit elle-même."""
        depose = self.stockage.lire("personnes", self.cle, "source", defaut={"texte": ""})["texte"]
        return [depose, *rassembler(self.stockage, self.cle)]
