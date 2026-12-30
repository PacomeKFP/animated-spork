"""Assemblage du serveur web."""

from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from serveur import routes_admin, routes_offres, routes_personne, routes_reglages
from serveur.stockage import CleInvalide

PROTECTION = {
    "Content-Security-Policy": "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; "
    "connect-src 'self' data: blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Robots-Tag": "noindex, nofollow",
}


async def proteger(requete: Request, suite):
    reponse = await suite(requete)
    reponse.headers.update(PROTECTION)
    if requete.url.path.startswith("/api") or not requete.url.path.startswith("/assets"):
        reponse.headers["Cache-Control"] = "no-store"
    return reponse


def refuser(_: Request, erreur: CleInvalide):
    return JSONResponse({"detail": str(erreur)}, 422)


def creer(stockage, pages, moteur, **travaux):
    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    app.state.stockage, app.state.moteur = stockage, moteur
    for nom, travail in travaux.items():
        setattr(app.state, nom, travail)
    app.add_middleware(GZipMiddleware)
    app.middleware("http")(proteger)
    app.add_exception_handler(CleInvalide, refuser)
    for module in (routes_personne, routes_offres, routes_admin, routes_reglages):
        app.include_router(module.routes)
    app.mount("/assets", StaticFiles(directory=Path(pages) / "assets"))
    for chemin in ("/", "/admin"):
        app.get(chemin)(lambda: FileResponse(Path(pages) / "index.html"))
    return app
