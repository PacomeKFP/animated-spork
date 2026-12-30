"""Espace d'une personne pendant sa préparation : contenu, notation et textes."""

from concurrent.futures import ThreadPoolExecutor

from serveur.annonces import contrat_de, nommer_contrat
from serveur.apports import enrichir
from serveur.assortiment import assortir
from serveur.dossier import completer_profils, constituer, reorienter
from serveur.fiches import APERCU
from serveur.intitules import a_reformuler, reformuler
from serveur.lecture import lire
from serveur.notation import noter_toutes
from serveur.notes import lire_note
from serveur.principal import lire_principal
from serveur.redaction import rediger
from serveur.suivi import suivre
from serveur.taches import fusionner
from serveur.tri import est_double

REDIGEES = 10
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
        return lisible and contrat_de(offre) in self.contenu["recherche"]["contrats"]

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

    def renoter(self):
        """Les offres déjà trouvées passent sur l'échelle actuelle et gardent leurs textes."""
        for court, analyse in self.analyser(self.contenu["offres"]).items():
            if court in self.contenu["analyses"]:
                self.contenu["analyses"][court]["notes"] = analyse["notes"]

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

    def en_attente(self, nombre):
        """Offres les plus proches dont le texte reste à écrire, sans celles que la personne a écartées."""
        analyses, suivi = self.contenu["analyses"], lire_note(self.stockage, self.cle, "suivi") or {}
        attente = [
            offre
            for offre in self.contenu["offres"]
            if analyses.get(offre["id"][:8], {}).get("redige") is False and not offre.get("apercu") and suivi.get(offre["id"]) != "ecarte"
        ]
        return sorted(attente, key=lambda offre: -sum(analyses[offre["id"][:8]]["notes"][:2]))[:nombre]

    def ecrire_textes(self):
        analyses, meilleures = self.contenu["analyses"], self.en_attente(REDIGEES)
        self.suivre("textes", f"Adaptation aux {len(meilleures)} offres les plus proches")
        with ThreadPoolExecutor(1) as equipe:
            intitules = equipe.submit(self.intituler)
            textes = rediger(self.generer, meilleures, self.texte, self.contenu, self.principal())
            intitules.result()
        for court, texte in textes.items():
            analyses[court] |= texte

    def intituler(self):
        """Un CV importé garde l'intitulé choisi par la personne tant qu'elle n'a pas demandé à l'adapter."""
        analyses = self.contenu["analyses"]
        if self.principal().get("propre"):
            return
        reformuler(self.generer, [offre for offre in self.contenu["offres"] if a_reformuler(offre, analyses[offre["id"][:8]])], self.contenu)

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
