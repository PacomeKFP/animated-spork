"""Préparation d'un espace : le calcul montre les offres d'abord, le modèle d'IA complète ensuite."""

from concurrent.futures import ThreadPoolExecutor
from itertools import batched

from serveur import catalogue
from serveur.annonces import annonce
from serveur.dossier import constituer, ebaucher
from serveur.espace import Espace
from serveur.fiches import interroger, lire_annonces, presenter
from serveur.fonds import proposer
from serveur.notation import noter_toutes, totaliser
from serveur.plateformes import actives
from serveur.redaction import rediger
from serveur.sens import comparer
from serveur.suivi import securiser
from serveur.taches import terminer
from serveur.textes import contient
from serveur.tri import classer, deviner_mots, filtrer, panacher

LOT = 12
PRETRI = 700
LECTURES = 180
POIDS_METIER = 45


class Preparation(Espace):
    def lire_cv(self):
        self.suivre("lecture", "Coordonnées, compétences et langues")
        self.catalogues, self.fonctions = actives(self.stockage)
        self.catalogue = list(catalogue.lire(self.stockage.racine / "catalogue", self.catalogues))
        if not self.contenu:
            mots = deviner_mots(self.lu["notions"], self.fiche["objectif"], [ligne["titre"] for ligne in self.catalogue]) if self.catalogue else []
            self.contenu = ebaucher(self.fiche, self.lu, self.texte, mots or list(self.lu["notions"])[:10])

    def fouiller(self, maximum):
        """Annonces déjà lues en entier, classées sur leur texte et sur la proximité du métier."""
        recherche, deja = self.contenu["recherche"], {offre["id"] for offre in self.contenu["offres"]}
        lues = proposer(self.stockage.racine, self.catalogues, recherche, self.lu["notions"], LECTURES)
        candidates = [offre for offre in lues if offre["id"] not in deja and not any(contient(offre["titre"], mot) for mot in recherche["exclus"])]
        if not candidates:
            return []
        analyses = noter_toutes(candidates, self.lu, self.vises(), recherche["contrats"], detail=False)
        metiers = comparer([offre["titre"] for offre in candidates], self.vises()).max(axis=1)
        notes = [totaliser(analyses[offre["id"][:8]]["notes"]) + POIDS_METIER * proche for offre, proche in zip(candidates, metiers, strict=True)]
        return [candidates[rang] for rang in sorted(range(len(notes)), key=lambda rang: -notes[rang])[:maximum]]

    def chercher(self, maximum, etape="offres"):
        recherche = self.contenu["recherche"]
        self.suivre(etape, f"Tri de {len(self.catalogue)} offres")
        self.faites = 0
        with ThreadPoolExecutor(1) as equipe:
            directes = equipe.submit(interroger, self.fonctions, recherche)
            completes = self.fouiller(maximum * 2 // 3)
            self.lire_offres(completes, maximum, etape)
            proches = [presenter(ligne) for ligne in filtrer(self.catalogue, recherche, PRETRI)]
            self.lues = len(self.catalogue) + len(directes.result())
        classees = classer(proches + directes.result(), recherche, self.vises(), self.contenu["offres"])
        self.lire_offres(lire_annonces(panacher(classees, maximum - len(completes))), maximum, etape)

    def lire_offres(self, offres, total, etape):
        for lot in batched(offres, LOT):
            self.ajouter(self.retenir(lot))
            self.faites = min(total, self.faites + len(lot))
            self.suivre(etape, f"{len(self.contenu['offres'])} offres comparées à ton CV", self.faites, total)

    def derouler(self, collee):
        self.lire_cv()
        with ThreadPoolExecutor(1) as equipe:
            promesse = equipe.submit(constituer, self.generer, self.texte, self.fiche, self.lu) if self.neuf else None
            if collee:
                self.ajouter([annonce(**collee)])
            else:
                self.chercher(self.maximum // 2 if self.neuf else self.maximum)
            self.structurer(promesse)
        if self.neuf and not collee:
            self.chercher(self.maximum - self.maximum // 2, "metiers")
        self.ecrire_textes()
        self.enregistrer()
        self.suivre("pret", "Annonce ajoutée" if collee else f"{len(self.contenu['offres'])} offres, {self.lues} annonces parcourues")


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
