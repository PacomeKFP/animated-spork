"""Préparation d'un espace : le calcul montre les offres d'abord, le modèle d'IA complète ensuite."""

from concurrent.futures import ThreadPoolExecutor

from serveur import catalogue
from serveur.annonces import annonce
from serveur.dossier import constituer, ebaucher
from serveur.espace import Espace
from serveur.fiches import interroger, lire_annonces, presenter
from serveur.plateformes import actives
from serveur.redaction import rediger
from serveur.suivi import securiser
from serveur.taches import terminer
from serveur.tri import classer, deviner_mots, filtrer, panacher

LOT = 12
PRETRI = 700


class Preparation(Espace):
    def lire_cv(self):
        self.suivre("lecture", "Coordonnées, compétences et langues")
        catalogues, self.fonctions = actives(self.stockage)
        self.catalogue = list(catalogue.lire(self.stockage.racine / "catalogue", catalogues))
        if not self.contenu:
            mots = deviner_mots(self.lu["notions"], self.fiche["objectif"], [ligne["titre"] for ligne in self.catalogue]) if self.catalogue else []
            self.contenu = ebaucher(self.fiche, self.lu, self.texte, mots or list(self.lu["notions"])[:10])

    def chercher(self, maximum, etape="offres"):
        recherche = self.contenu["recherche"]
        self.suivre(etape, f"Tri de {len(self.catalogue)} intitulés et de {len(self.fonctions)} plateformes en direct")
        directes = interroger(self.fonctions, recherche)
        proches = [presenter(ligne) for ligne in filtrer(self.catalogue, recherche, PRETRI)]
        self.lues = len(self.catalogue) + len(directes)
        classees = classer(proches + directes, recherche, self.vises(), self.contenu["offres"])
        return panacher(classees, maximum)

    def lire_offres(self, retenues, etape="offres"):
        lot, faites = [], 0
        for offre in lire_annonces(retenues):
            lot.append(offre)
            if len(lot) == LOT:
                self.ajouter(self.retenir(lot))
                faites += LOT
                lot = []
                self.suivre(etape, f"{len(self.contenu['offres'])} offres comparées à ton CV", faites, len(retenues))
        self.ajouter(self.retenir(lot))

    def derouler(self, collee):
        self.lire_cv()
        with ThreadPoolExecutor(1) as equipe:
            promesse = equipe.submit(constituer, self.generer, self.texte, self.fiche, self.lu) if self.neuf else None
            if collee:
                self.ajouter([annonce(**collee)])
            else:
                self.lire_offres(self.chercher(self.maximum // 2 if self.neuf else self.maximum))
            self.structurer(promesse)
        if self.neuf and not collee:
            self.lire_offres(self.chercher(self.maximum - self.maximum // 2, "metiers"), "metiers")
        self.ecrire_textes()
        self.enregistrer()
        self.suivre("pret", "Annonce ajoutée" if collee else f"{len(self.contenu['offres'])} offres, {self.lues} intitulés parcourus")


def preparer(stockage, cle, generer, maximum, collee=None):
    securiser(stockage, cle, lambda: Preparation(stockage, cle, generer, maximum).derouler(collee))


def rediger_une(stockage, cle, generer, identifiant):
    stockage.actualiser()
    court, textes = identifiant[:8], {}
    try:
        espace = Espace(stockage, cle, generer, 0)
        textes = rediger(generer, [offre for offre in espace.contenu["offres"] if offre["id"] == identifiant], espace.texte, espace.contenu)
    finally:
        terminer(stockage, cle, court, textes.get(court))
