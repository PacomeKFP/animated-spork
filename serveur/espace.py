"""Espace d'une personne pendant sa préparation : son contenu et la notation de ses offres."""

from serveur.annonces import contrat_de, est_close, nommer_contrat
from serveur.apports import enrichir
from serveur.assortiment import assortir
from serveur.dossier import completer_profils, constituer, reorienter
from serveur.fiches import APERCU
from serveur.lecture import lire
from serveur.notation import noter_toutes
from serveur.notes import lire_note
from serveur.principal import lire_principal
from serveur.suivi import suivre
from serveur.taches import fusionner
from serveur.tri import est_double

PRUDENCE = 0.75
INTITULE_SEUL = "Annonce à lire sur son site avant de postuler, seul son intitulé est connu ici"


class Espace:
    def __init__(self, stockage, cle, generer, maximum):
        self.stockage, self.cle, self.generer, self.maximum = stockage, cle, generer, maximum
        source = stockage.lire("personnes", cle, "source", defaut={"texte": ""})["texte"]
        self.fiche = {"accord": "neutre", "sans_cv": not source} | stockage.lire("personnes", cle, "fiche")
        self.texte = enrichir(stockage, cle, source)
        self.contenu = stockage.lire("personnes", cle, "contenu")
        if self.contenu:
            fusionner(stockage, cle, self.contenu)
        self.lu = lire(self.texte, self.fiche["objectif"]) | {"raretes": stockage.lire("raretes", defaut={})}
        self.prets = {}
        self.neuf = not self.contenu or not self.contenu["cv"]
        self.reoriente = self.neuf or bool(self.fiche.get("reorienter"))

    def suivre(self, *etat):
        suivre(self.stockage, self.cle, *etat)

    def enregistrer(self):
        self.stockage.ecrire("personnes", self.cle, "contenu", valeur=self.contenu)

    def principal(self):
        return lire_principal(self.stockage, self.cle, self.contenu)

    def vises(self):
        recherche = self.contenu["recherche"]
        metiers = [] if self.reoriente else [famille["nom"] for famille in self.contenu["cv"]["familles"].values()]
        return [texte for texte in [self.fiche["objectif"], *metiers, " ".join(recherche["mots"][:4]), *recherche["mots"][:6]] if texte]

    def convient(self, offre):
        lisible = offre.get("apercu") or len(offre["description"]) > 200
        return lisible and not est_close(offre) and contrat_de(offre) in self.contenu["recherche"]["contrats"]

    def retenir(self, offres):
        gardees = [offre for offre in offres if self.convient(offre)]
        return [offre for rang, offre in enumerate(gardees) if not est_double(offre, [*self.contenu["offres"], *gardees[:rang]])]

    def analyser(self, offres):
        lisibles = [offre | {"description": ""} if offre.get("apercu") else offre for offre in offres]
        analyses = noter_toutes(lisibles, self.lu, self.vises(), self.contenu["recherche"]["contrats"], self.prets)
        for offre in offres:
            if offre.get("apercu"):
                analyse = analyses[offre["id"][:8]]
                missions, notions, *reste = analyse["notes"]
                analyse |= {"vigilance": [INTITULE_SEUL], "notes": [round(PRUDENCE * missions, 1), round(PRUDENCE * notions, 1), *reste]}
        return analyses

    def retirer_closes(self):
        """Les offres closes s'en vont, sauf celles que la personne suit ou dont elle a retouché le CV."""
        suivies = lire_note(self.stockage, self.cle, "suivi") or {}
        retouches = self.stockage.lister("personnes", self.cle, "notes")
        self.contenu["offres"] = [
            offre for offre in self.contenu["offres"] if not est_close(offre) or offre["id"] in suivies or f"cv-{offre['id']}" in retouches
        ]

    def renoter(self):
        """Toutes les offres passent sur la même échelle. Les raisons calculées suivent la note, les textes écrits restent."""
        for court, neuve in self.analyser(self.contenu["offres"]).items():
            connue = self.contenu["analyses"].get(court, {})
            if "redige" in connue:
                connue |= neuve | {"forces": neuve["forces"] + connue["forces"][1:]}
            elif connue:
                connue["notes"] = neuve["notes"]
        self.enregistrer()

    def ajouter(self, offres):
        analyses = self.analyser(offres)
        for offre in offres:
            offre |= {"description": offre["description"] or APERCU, "contrat": nommer_contrat(offre)}
        nouvelles = {offre["id"] for offre in offres}
        self.contenu["analyses"] |= analyses
        self.contenu["offres"] = [offre for offre in self.contenu["offres"] if offre["id"] not in nouvelles] + offres
        if not self.reoriente:
            assortir(self.contenu, offres, self.principal())
        self.enregistrer()

    def adaptables(self):
        analyses = self.contenu["analyses"]
        return [offre for offre in self.contenu["offres"] if self.reoriente or analyses.get(offre["id"][:8], {}).get("redige") is False]

    def constituer(self):
        if self.neuf:
            return constituer(self.generer, self.texte, self.fiche, self.lu)
        return reorienter(self.generer, self.texte, self.fiche, self.contenu["cv"])

    def structurer(self, promesse):
        self.suivre("metiers", "Mise en forme du CV et choix des métiers")
        if promesse:
            self.contenu |= promesse.result()
        else:
            completer_profils(self.generer, self.contenu, self.texte)
        assortir(self.contenu, self.adaptables(), self.principal())
        self.reoriente = False
        self.enregistrer()
