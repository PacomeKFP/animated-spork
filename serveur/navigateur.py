"""Travaux d'un navigateur sans écran : le PDF d'un CV et l'image d'un formulaire public."""

import base64
import io
import re
from contextlib import contextmanager, suppress
from pathlib import Path

import pypdfium2
from playwright.sync_api import TimeoutError as Depassement
from playwright.sync_api import sync_playwright

SITE = "http://candidatures.local"
ATTENTE = 30_000
CALME = 6_000
NETTETE = 1.6
LETTRES_EXACTES = ["--font-render-hinting=none", "--enable-font-subpixel-positioning"]
ADRESSE_PUBLIQUE = re.compile(r"https://(?!\d+(?:\.\d+){3})[\w-]+(?:\.[\w-]+)+(?:/|$|\?)")
# Retire les bandeaux qui cachent le formulaire, puis donne le nom et la place de chaque champ sur l'image.
RELEVER = """() => {
  for (const element of document.querySelectorAll("body *"))
    if (getComputedStyle(element).position === "fixed") element.style.visibility = "hidden";
  const champs = document.querySelectorAll("input:not([type=hidden]), select, textarea, button, [role=button], [role=combobox]");
  return [...champs].flatMap((champ) => {
    const { x, y, width, height } = champ.getBoundingClientRect();
    const nom = champ.labels?.[0]?.innerText || champ.getAttribute("aria-label") || champ.innerText || champ.placeholder || champ.name || "";
    const cadre = [x + scrollX, y + scrollY, width, height].map(Math.round);
    const visible = width > 0 && height > 0 && getComputedStyle(champ).visibility !== "hidden";
    return visible ? [{ genre: champ.type || champ.tagName.toLowerCase(), nom: nom.trim().slice(0, 200), cadre }] : [];
  });
}"""


@contextmanager
def ouvrir_page(**options):
    with sync_playwright() as outil:
        navigateur = outil.chromium.launch(args=LETTRES_EXACTES)
        page = navigateur.new_page(**options)
        page.set_default_timeout(ATTENTE)
        yield page
        navigateur.close()


def servir(pages):
    """Répond avec les fichiers du site, sans jamais sortir sur internet."""

    def repondre(route):
        fichier = Path(pages) / route.request.url.removeprefix(SITE).split("?")[0].strip("/")
        route.fulfill(path=fichier if fichier.is_file() else Path(pages) / "index.html")

    return repondre


def imprimer(document, pages):
    """PDF du CV, produit par le même éditeur que chez la personne, et image de chaque page."""
    with ouvrir_page(device_scale_factor=2) as page:
        page.route("**/*", servir(pages))
        page.goto(f"{SITE}/tirage")
        page.wait_for_function("() => !!window.tirer")
        with page.expect_download() as recu:
            page.evaluate("cv => window.tirer(cv)", document)
        octets = Path(recu.value.path()).read_bytes()
    return {"pdf": octets, "pages": [convertir(feuille.render(scale=NETTETE).to_pil()) for feuille in pypdfium2.PdfDocument(octets)]}


def convertir(image):
    sortie = io.BytesIO()
    image.save(sortie, "JPEG", quality=82)
    return sortie.getvalue()


def photographier(adresse):
    """Formulaire vide, tel qu'un visiteur le voit : son image, sa structure et la place de ses champs."""
    if not ADRESSE_PUBLIQUE.match(adresse):
        return None
    with ouvrir_page(locale="fr-FR", viewport={"width": 1280, "height": 900}) as page:
        page.goto(adresse)
        with suppress(Depassement):
            page.wait_for_load_state("networkidle", timeout=CALME)
        vue = {"adresse": page.url, "titre": page.title(), "structure": page.locator("body").aria_snapshot(), "champs": page.evaluate(RELEVER)}
        image = page.screenshot(full_page=True, type="jpeg", quality=55)
        return vue | {"image": base64.b64encode(image).decode()}
