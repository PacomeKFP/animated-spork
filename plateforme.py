"""Déploiement Modal : `modal deploy plateforme.py`. Le modèle interne se déploie à part avec `modele.py`."""

import time
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import modal

DONNEES = "/donnees"
PARIS = ZoneInfo("Europe/Paris")
PASSAGE = 55 * 60
RETARD, MATIN = 4_000, 7
SENS = "ibm-granite/granite-embedding-97m-multilingual-r2"
FICHIERS = ["tokenizer.json", "onnx/model.onnx"]
MCP = "mcp==2.4.1"
CHROMIUM = "playwright install --with-deps --only-shell chromium"
PAQUETS = ["fastapi==0.170.3", "python-multipart==0.0.37", "pypdf==7.4.2", "httpx==0.29.0", "cryptography==51.0.1"]

app = modal.App("candidatures")
volume = modal.Volume.from_name("candidatures-donnees", create_if_missing=True, version=2)
secret = modal.Secret.from_name("candidatures-acces")


def installer_sens():
    from huggingface_hub import hf_hub_download

    for fichier in FICHIERS:
        hf_hub_download(SENS, fichier, local_dir="/sens")


def ajouter_serveur(image):
    return image.add_local_python_source("serveur").add_local_dir("serveur/reperes", "/root/serveur/reperes")


base = modal.Image.debian_slim(python_version="3.13").uv_pip_install(*PAQUETS)
site = ajouter_serveur(base).add_local_dir("web/dist", "/pages")


def avec_sens(moteur):
    return ajouter_serveur(base.uv_pip_install("numpy", moteur, "tokenizers<1", "huggingface_hub").run_function(installer_sens))


def installer_voix():
    import onnx_asr

    onnx_asr.load_model("nemo-parakeet-tdt-0.6b-v3", quantization="int8")


calcul, calcul_gpu = avec_sens("onnxruntime"), avec_sens("onnxruntime-gpu[cuda,cudnn]")
voix = ajouter_serveur(
    modal.Image.debian_slim(python_version="3.13").uv_pip_install("onnx-asr[hub]==0.13.*", "onnxruntime", "numpy", "av").run_function(installer_voix)
)
chrome = ajouter_serveur(
    modal.Image.debian_slim(python_version="3.13").uv_pip_install("playwright==1.66.*", "pypdfium2", "pillow").run_commands(CHROMIUM)
).add_local_dir("web/dist", "/pages")
commun = {"volumes": {DONNEES: volume}, "secrets": [secret]}


def ouvrir():
    from serveur.stockage import Stockage

    return Stockage(DONNEES, volume.commit, volume.reload)


def moteur(stockage):
    from serveur.moteur import interne, par_api
    from serveur.reglages import ouvrir_ia

    ia = ouvrir_ia(stockage)
    return par_api(ia) if ia["moteur"] == "api" else interne()


@app.function(image=calcul, cpu=(1, 8), memory=(2048, 8192), timeout=1800, max_containers=8, scaledown_window=10, **commun)
def preparer(cle, annonce=None):
    from serveur.preparation import preparer as derouler
    from serveur.reglages import lire_ia

    stockage = ouvrir()
    derouler(stockage, cle, moteur(stockage), lire_ia(stockage)["maximum"], annonce)
    reperer.spawn(cle)


@app.function(image=ajouter_serveur(base), cpu=0.125, memory=256, timeout=900, max_containers=2, scaledown_window=5, **commun)
def reperer(cle):
    from serveur.contacts import reperer_meilleures

    reperer_meilleures(ouvrir(), cle)


@app.function(image=calcul, timeout=600, max_containers=3, scaledown_window=10, **commun)
def rediger(cle, identifiant):
    from serveur.ecriture import ecrire_demandee

    stockage = ouvrir()
    ecrire_demandee(stockage, cle, moteur(stockage), identifiant)


@app.function(image=calcul, timeout=600, max_containers=3, scaledown_window=10, **commun)
def ranger(cle):
    from serveur.recits import ranger as derouler

    stockage = ouvrir()
    derouler(stockage, cle, moteur(stockage))


@app.cls(image=voix, cpu=4, memory=(2048, 6144), timeout=120, max_containers=3, scaledown_window=60)
class Dictee:
    @modal.enter()
    def charger(self):
        from serveur.voix import charger

        self.modele = charger()

    @modal.method()
    def transcrire(self, octets):
        from serveur.voix import transcrire

        return transcrire(self.modele, octets)


@app.function(image=chrome, cpu=1, memory=1024, timeout=120, max_containers=3, scaledown_window=30)
def imprimer(document):
    from serveur.navigateur import imprimer as derouler

    return derouler(document, "/pages")


@app.function(image=chrome, cpu=1, memory=1024, timeout=120, max_containers=2, scaledown_window=5)
def observer(adresse):
    from serveur.navigateur import photographier as derouler

    return derouler(adresse)


@app.function(image=ajouter_serveur(base), cpu=0.125, memory=256, timeout=300, max_containers=2, scaledown_window=5, **commun)
def photographier(dossier, cle, adresse):
    """Le navigateur qui ouvre la page inconnue n'a accès à aucune donnée : l'image est rangée ici."""
    if photo := observer.remote(adresse):
        ouvrir().ecrire("photos", dossier, cle, valeur=photo)


@app.function(image=calcul, timeout=1800, scaledown_window=5, **commun)
def collecter(cle):
    from serveur.catalogue import collecter as derouler

    volumes = derouler(Path(DONNEES) / "catalogue", cle)
    volume.commit()
    return volumes


@app.function(image=calcul, cpu=(0.25, 8), memory=1024, timeout=2400, max_containers=6, scaledown_window=5, **commun)
def ordonner(cle):
    from serveur.catalogue import lire
    from serveur.priorites import ordonner as derouler

    stockage = ouvrir()
    return derouler(stockage, cle, lire(stockage.racine / "catalogue", [cle]))


@app.function(image=calcul, cpu=0.125, memory=384, timeout=59 * 60, max_containers=6, scaledown_window=5, **commun)
def lire_annonces(cle, duree=PASSAGE):
    from serveur.catalogue import lire
    from serveur.collecte import collecter as derouler

    stockage = ouvrir()
    derouler(stockage, cle, lire(stockage.racine / "catalogue", [cle]), duree)


@app.function(image=calcul, timeout=2400, schedule=modal.Cron("0 5 * * *", timezone="Europe/Paris"), **commun)
def actualiser_catalogue():
    from serveur.annuaire import purger
    from serveur.plateformes import actives
    from serveur.rythme import relancer_echues
    from serveur.tri import SANS_FICHE

    stockage = ouvrir()
    cles = actives(stockage)[0]
    recus = zip(cles, collecter.map(cles, return_exceptions=True), strict=True)
    trouves = {cle: nombre for cle, nombre in recus if isinstance(nombre, int) and nombre}
    stockage.actualiser()
    stockage.ecrire("volumes", valeur=stockage.lire("volumes", defaut={}) | trouves | {"date": int(time.time())})
    purger(stockage)
    relancer_echues(stockage, preparer.spawn)
    for cle in set(cles) - SANS_FICHE:
        ordonner.spawn(cle)


@app.function(image=calcul_gpu, gpu="L4", cpu=2, memory=(4096, 16_384), timeout=3600, max_containers=1, scaledown_window=5, **commun)
def indexer(cles):
    from serveur.index import indexer as derouler
    from serveur.index import mesurer_raretes

    stockage = ouvrir()
    totaux = {cle: derouler(stockage, cle) for cle in cles}
    mesurer_raretes(stockage)
    return totaux


@app.function(image=calcul, schedule=modal.Cron("5 * * * *"), **commun)
def poursuivre_collecte():
    """Chaque heure, un passage par site : une coupure ne coûte jamais plus que le passage en cours."""
    from serveur.index import en_retard
    from serveur.plateformes import actives
    from serveur.tri import SANS_FICHE

    stockage = ouvrir()
    cles = sorted(set(actives(stockage)[0]) - SANS_FICHE)
    for cle in cles:
        lire_annonces.spawn(cle)
    retard = en_retard(stockage, cles)
    if retard >= RETARD or retard and datetime.now(PARIS).hour == MATIN:
        indexer.spawn(cles)


@app.function(image=ajouter_serveur(base.uv_pip_install(MCP)), max_containers=1, scaledown_window=60, **commun)
@modal.concurrent(max_inputs=20)
@modal.asgi_app(label="candidatures-agent")
def agent():
    from serveur.agent.porte import creer

    return creer(ouvrir(), agent.get_web_url(), imprimer=imprimer.remote, photographier=photographier.spawn, lancer=preparer.spawn)


@app.function(image=site, max_containers=1, scaledown_window=120, **commun)
@modal.concurrent(max_inputs=50)
@modal.asgi_app(label="candidatures")
def web():
    from serveur.api import creer

    travaux = {"lancer": preparer, "rediger": rediger, "ranger": ranger, "collecter": actualiser_catalogue}
    travaux = {nom: travail.spawn for nom, travail in travaux.items()} | {"transcrire": Dictee().transcrire.remote}
    return creer(ouvrir(), "/pages", moteur, agent=agent.get_web_url(), **travaux)
