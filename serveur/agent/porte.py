"""Porte des agents : les mêmes outils par MCP, pour Claude, ou par de simples requêtes."""

from urllib.parse import urlsplit

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.server.transport_security import TransportSecuritySettings
from mcp.types import ToolAnnotations
from starlette.concurrency import run_in_threadpool

from serveur import cles
from serveur.agent import candidature, contacts, cv, offres
from serveur.agent.consignes import CONSIGNES
from serveur.agent.moi import MOI, Moi
from serveur.coffre import desceller

DUREE = 3600
LECTURE = ToolAnnotations(read_only_hint=True, open_world_hint=False)
ECRITURE = ToolAnnotations(read_only_hint=False, destructive_hint=False, open_world_hint=False)
LECTEURS = [offres.lister_offres, offres.lire_offre, cv.lire_cv, cv.voir_cv, cv.lire_parcours]
AUTEURS = [
    *(offres.suivre_offre, contacts.chercher_contacts, contacts.proposer_contact, offres.proposer_offre),
    *(cv.modifier_cv, cv.noter_parcours, candidature.noter_page, candidature.poser_questions),
]


def assembler():
    serveur = MCPServer("Candidatures", instructions=CONSIGNES)
    for indications, outil in [*((LECTURE, outil) for outil in LECTEURS), *((ECRITURE, outil) for outil in AUTEURS)]:
        serveur.add_tool(outil, annotations=indications, structured_output=False)
    return serveur


def creer(stockage, adresse, **travaux):
    serveur = assembler()
    hote = TransportSecuritySettings(allowed_hosts=[urlsplit(adresse).netloc])
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, lifespan=lambda _: serveur.session_manager.run())

    @app.middleware("http")
    async def reconnaitre(requete: Request, suite):
        """Chaque demande porte la clé d'une personne ; seul le lien temporaire d'un PDF s'en passe."""
        if not requete.url.path.startswith("/cv/"):
            recue = requete.headers.get("authorization", "").removeprefix("Bearer ").strip()
            await run_in_threadpool(stockage.actualiser)
            cle = await run_in_threadpool(cles.reconnaitre, stockage, recue)
            if not cle:
                return JSONResponse({"detail": "Clé absente ou retirée. Elle se crée dans « Mon agent »."}, 401, {"WWW-Authenticate": "Bearer"})
            MOI.set(Moi(stockage, cle, adresse, travaux))
        return await suite(requete)

    @app.get("/cv/{jeton}")
    def telecharger(jeton: str):
        cle, offre = desceller(jeton, DUREE) or (None, "")
        if not cle:
            raise HTTPException(404, "Ce lien a expiré : demande-en un autre avec voir_cv.")
        stockage.actualiser()
        try:
            _, document, nom = Moi(stockage, cle, adresse, travaux).cv(offre)
        except ToolError as erreur:
            raise HTTPException(404, str(erreur)) from erreur
        entetes = {"Content-Disposition": f'attachment; filename="{cv.nommer_fichier(document, nom if offre else "")}"'}
        return Response(travaux["imprimer"](document)["pdf"], media_type="application/pdf", headers=entetes)

    @app.get("/outils")
    async def decrire():
        return [outil.model_dump(include={"name", "description", "input_schema"}) for outil in await serveur.list_tools()]

    @app.post("/outils/{nom}")
    async def utiliser(nom: str, arguments: dict):
        try:
            return (await serveur.call_tool(nom, arguments)).content
        except ToolError as erreur:
            raise HTTPException(422, str(erreur)) from erreur

    app.mount("/", serveur.streamable_http_app(stateless_http=True, json_response=True, transport_security=hote))
    return app
