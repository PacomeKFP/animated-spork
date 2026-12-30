"""Préparation d'un espace : le calcul montre les offres d'abord, le modèle d'IA complète ensuite."""

from concurrent.futures import ThreadPoolExecutor
from itertools import batched

from serveur import catalogue, personnes
from serveur.annonces import annonce
from serveur.dossier import ebaucher
from serveur.ecriture import ecrire_premiers
from serveur.espace import Espace
from serveur.fiches import interroger, lire_annonces, presenter
from serveur.plateformes import actives
from serveur.recherche import fouiller, retrouver
from serveur.sens import moyenne
from serveur.suivi import securiser
from serveur.textes import contient
from serveur.tri import classer, deviner_mots, filtrer, panacher

LOT = 12
PRETRI = 700


class Preparation(Espace):
    def lire_cv(self):
        self.suivre("lecture", "Coordonnées, compétences et langues")
        self.catalogues, self.fonctions = actives(self.stockage)
        with ThreadPoolExecutor(1) as equipe:
            equipe.submit(moyenne)
            self.catalogue = list(catalogue.lire(self.stockage.racine / "catalogue", self.catalogues))
            if self.reoriente:
                mots = deviner_mots(self.lu["notions"], self.fiche["objectif"], [ligne["titre"] for ligne in self.catalogue]) if self.catalogue else []
                deja = {nom: valeur for nom, valeur in (self.contenu or {}).items() if nom in ("nom", "cv", "offres", "analyses")}
                self.contenu = ebaucher(self.fiche, self.lu, self.texte, mots or list(self.lu["notions"])[:10]) | deja

    def fouiller(self, maximum):
        """Annonces déjà lues en entier, classées sur leur contenu et sur les métiers visés."""
        recherche = self.contenu["recherche"]
        deja = {offre["id"] for offre in self.contenu["offres"]}
        trouvees, self.indexees = fouiller(self.stockage.racine, self.catalogues, recherche["contrats"], self.lu, self.vises())
        candidates = [
            trouvee for trouvee in trouvees if trouvee[1]["id"] not in deja and not any(contient(trouvee[1]["titre"], mot) for mot in recherche["exclus"])
        ]
        self.prets |= {offre["id"]: vecteurs for _, offre, vecteurs in candidates}
        return self.retenir([offre for _, offre, _ in candidates])[:maximum]

    def chercher(self, maximum, etape="offres"):
        recherche = self.contenu["recherche"]
        self.suivre(etape, f"Tri de {len(self.catalogue)} offres")
        self.faites = 0
        with ThreadPoolExecutor(1) as equipe:
            directes = equipe.submit(interroger, self.fonctions, recherche)
            completes = self.fouiller(maximum * 4 // 5)
            self.montrer(completes, maximum, etape)
            inconnues = (ligne for ligne in self.catalogue if ligne["url"] not in self.indexees)
            proches = [presenter(ligne) for ligne in filtrer(inconnues, recherche, PRETRI)]
            self.lues = len(self.catalogue) + len(directes.result())
        classees = classer(proches + directes.result(), recherche, self.vises(), self.contenu["offres"])
        self.lire_offres(lire_annonces(panacher(classees, maximum - len(completes))), maximum, etape)

    def renoter(self):
        """Les phrases des offres connues sont presque toutes dans l'index : seules les autres restent à calculer."""
        urls = {offre["url"] for offre in self.contenu["offres"] if offre["id"] not in self.prets}
        self.prets |= retrouver(self.stockage.racine, self.catalogues, self.contenu["recherche"]["contrats"], urls)
        super().renoter()

    def lire_offres(self, offres, total, etape):
        for lot in batched(offres, LOT):
            self.montrer(self.retenir(lot), total, etape)

    def montrer(self, offres, total, etape):
        self.ajouter(offres)
        self.faites = min(total, self.faites + len(offres))
        self.suivre(etape, f"{len(self.contenu['offres'])} offres comparées à ton {'parcours' if self.fiche['sans_cv'] else 'CV'}", self.faites, total)

    def derouler(self, collee):
        self.lire_cv()
        with ThreadPoolExecutor(1) as equipe:
            entiere, promesse = not self.reoriente, equipe.submit(self.constituer) if self.reoriente else None
            if collee:
                self.ajouter([annonce(**collee)])
            else:
                self.retirer_closes()
                self.chercher(self.maximum if entiere else self.maximum // 2)
            self.structurer(promesse)
        if not collee:
            self.renoter()
            if not entiere:
                self.chercher(self.maximum - self.maximum // 2, "metiers")
        personnes.confirmer(self.stockage, self.cle)
        ecrire_premiers(self)
        self.enregistrer()
        self.suivre("pret", "Annonce ajoutée" if collee else f"{len(self.contenu['offres'])} offres, {self.lues} annonces parcourues")


def preparer(stockage, cle, generer, maximum, collee=None):
    securiser(stockage, cle, lambda: Preparation(stockage, cle, generer, maximum).derouler(collee))
