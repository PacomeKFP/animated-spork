"""Un agent travaille dans l'espace d'une seule personne, avec sa clé, par MCP ou par de simples requêtes."""

import json

import pytest
from fastapi.testclient import TestClient

from essais.conftest import OFFRE
from essais.test_serveur import ajouter, entrer
from serveur import contacts
from serveur.agent import porte
from serveur.principal import confier

ADRESSE = "http://testserver"


class Agent:
    def __init__(self, porte, cle):
        self.porte, self.entetes = porte, {"Authorization": f"Bearer {cle}"}

    def utiliser(self, outil, attendu=200, **arguments):
        reponse = self.porte.post(f"/outils/{outil}", json=arguments, headers=self.entetes)
        assert reponse.status_code == attendu, reponse.text
        return reponse.json()[0]["text"] if attendu == 200 else reponse.json()["detail"]

    def demander(self, methode, **parametres):
        corps = {"jsonrpc": "2.0", "id": 1, "method": methode, "params": parametres}
        acces = self.entetes | {"Accept": "application/json, text/event-stream"}
        return self.porte.post("/mcp", json=corps, headers=acces).json()["result"]


@pytest.fixture
def monde(site):
    """Site, porte des agents, clé d'une personne et travaux demandés."""
    personne, demandes = ajouter(site), []
    cle = site.post("/api/moi/agent", headers=entrer(personne)).json()
    travaux = {
        "imprimer": lambda document: demandes.append(document) or {"pdf": b"%PDF", "pages": [b"image"]},
        "photographier": lambda *page: demandes.append(page),
        "lancer": lambda *offre: demandes.append(offre),
    }
    with TestClient(porte.creer(site.app.state.stockage, ADRESSE, **travaux)) as entree:
        yield site, personne, Agent(entree, cle), demandes


def offre_de(agent):
    return agent.utiliser("lister_offres").split("\n")[1].split(" | ")[0]


def test_claude_se_connecte_et_voit_les_outils(monde):
    _, _, agent, _ = monde
    accueil = agent.demander("initialize", protocolVersion="2025-06-18", capabilities={}, clientInfo={"name": "essai", "version": "1"})
    assert "accord" in accueil["instructions"]
    outils = {outil["name"]: outil for outil in agent.demander("tools/list")["tools"]}
    assert len(outils) == 13
    assert outils["lire_offre"]["annotations"]["readOnlyHint"]
    reponse = agent.demander("tools/call", name="lister_offres", arguments={})
    assert reponse["content"][0]["text"].startswith("1 offres")


def test_sans_cle_ou_avec_une_cle_retiree_rien_ne_s_ouvre(monde):
    site, personne, agent, _ = monde
    assert Agent(agent.porte, "").porte.get("/outils").status_code == 401
    assert agent.porte.get("/outils", headers=entrer(personne)).status_code == 401
    assert site.get("/api/moi", headers=agent.entetes).status_code == 401
    assert agent.porte.get("/outils", headers=agent.entetes).status_code == 200
    assert site.delete("/api/moi/agent", headers=entrer(personne)).status_code == 200
    assert agent.porte.get("/outils", headers=agent.entetes).status_code == 401


def test_l_agent_lit_et_suit_une_offre(monde):
    site, personne, agent, _ = monde
    offre = offre_de(agent)
    texte = agent.utiliser("lire_offre", offre=offre)
    assert OFFRE["url"] in texte
    assert "cartographie des risques" in texte
    assert "postulée" in agent.utiliser("suivre_offre", offre=offre, statut="postule")
    suivi = json.loads(site.get("/api/moi", headers=entrer(personne)).json()["notes"]["suivi"]["json"])
    assert list(suivi.values()) == ["postule"]
    assert "inconnue" in agent.utiliser("lire_offre", offre="00000000", attendu=422)


def test_la_retouche_d_un_agent_garde_la_version_de_la_personne(monde):
    site, personne, agent, _ = monde
    offre = offre_de(agent)
    cle, stockage = personne["cle"], site.app.state.stockage
    cv = json.loads(agent.utiliser("lire_cv", offre=offre))
    element = cv["rubriques"][1]["elements"][0]
    ou = f"{cv['rubriques'][1]['id']}/{element['id']}"
    reponse = agent.utiliser("modifier_cv", offre=offre, changements=[{"ou": ou, "champ": "lignes", "valeur": ["Audit de 12 processus et 47 contrôles."]}])
    assert "faire confirmer par la personne : 47" in reponse
    assert "47 contrôles" in agent.utiliser("lire_cv", offre=offre)
    note = next(nom for nom in stockage.lister("personnes", cle, "notes") if nom.startswith(f"cv-{offre}"))
    assert stockage.lister("personnes", cle, "notes") == [note]
    stockage.ecrire("personnes", cle, "notes", note, valeur={"json": json.dumps({"entete": {"nom": "Retouche"}, "sections": []}), "date": 1})
    confier(stockage, cle, note, {"entete": {}, "sections": []}, "Banque, avant ton agent")
    notes = site.get("/api/moi", headers=entrer(personne)).json()["notes"]
    assert "Retouche" in notes[f"cv-libre-{offre}"]["json"]
    assert "avant ton agent" in notes["mes-cv"]["json"]


def test_une_erreur_de_l_agent_ne_modifie_rien(monde):
    _, _, agent, _ = monde
    avant = agent.utiliser("lire_cv")
    changements = [{"ou": "entete", "champ": "titre", "valeur": "Auditrice"}, {"ou": "projets/absent", "champ": "titre", "valeur": "X"}]
    assert "Identifiants possibles" in agent.utiliser("modifier_cv", changements=changements, attendu=422)
    assert agent.utiliser("lire_cv") == avant


def test_le_pdf_se_telecharge_par_un_lien_temporaire(monde):
    _, _, agent, demandes = monde
    lien = agent.utiliser("voir_cv", offre=offre_de(agent)).removeprefix("PDF : ")
    fichier = agent.porte.get(lien.removeprefix(ADRESSE))
    assert (fichier.content, fichier.headers["content-disposition"]) == (b"%PDF", 'attachment; filename="CV_Awa_Diop_Banque.pdf"')
    assert demandes[0]["entete"]["nom"] == "Awa Diop"
    assert agent.porte.get("/cv/faux").status_code == 404


def test_un_contact_propose_doit_etre_lie_a_l_offre(monde):
    site, personne, agent, _ = monde
    offre = offre_de(agent)
    alix = {"offre": offre, "nom": "Alix Exemple", "poste": "Recrutement", "entreprise": "Banque", "lien": "https://exemple.fr/alix"}
    assert "Marseille est à" in agent.utiliser("proposer_contact", **alix, ville="Marseille", attendu=422)
    assert "la ville de l'offre" in agent.utiliser("proposer_contact", **alix, ville="Paris")
    contenu = site.app.state.stockage.lire("personnes", personne["cle"], "contenu")
    assert [contact["nom"] for contact in contacts.montrer(site.app.state.stockage, personne["cle"], contenu)[offre]["liste"]] == ["Alix Exemple"]


def test_les_questions_sans_reponse_vont_a_la_personne(monde):
    site, personne, agent, _ = monde
    agent.utiliser("poser_questions", offre=offre_de(agent), demandes=["As-tu le permis B ?", "As-tu le permis B ?"])
    [question] = site.get("/api/moi", headers=entrer(personne)).json()["questions"]
    assert "As-tu le permis B ?" in agent.utiliser("lire_parcours")
    assert site.put(f"/api/moi/questions/{question['id']}", json={"reponse": "Oui, depuis 2022"}, headers=entrer(personne)).status_code == 200
    parcours = json.loads(agent.utiliser("lire_parcours"))
    assert parcours["questions_en_attente"] == []
    assert parcours["informations"]["Autres informations"] == ["As-tu le permis B ? : Oui, depuis 2022"]


def test_les_pages_de_formulaire_sont_gardees_sans_donnees_personnelles(monde):
    site, personne, agent, demandes = monde
    champ = {"libelle": "Téléphone", "genre": "texte", "source": "cv", "information": "téléphone d'Awa Diop, 06 12 34 56 78"}
    page = {"offre": offre_de(agent), "adresse": "https://www.recrute.exemple/postuler?jeton=secret", "titre": "Postuler", "champs": [champ]}
    assert "Première page" in agent.utiliser("noter_page", **page)
    assert "vue 1 fois" in agent.utiliser("noter_page", **page, obstacle="CAPTCHA")
    assert [demande[0] for demande in demandes] == ["recrute-exemple"]
    recueil = site.get("/api/admin/formulaires", headers={"Authorization": "Bearer cle-admin"}).text
    assert not [secret for secret in ("06 12", "Diop", "secret", personne["cle"]) if secret in recueil]
    assert json.loads(recueil.split("\n")[0])["vus"] == 2
    assert len(site.get("/api/moi", headers=entrer(personne)).json()["candidatures"]) == 1
