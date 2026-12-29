"""Appels au modèle d'IA : interne sur Modal ou API compatible OpenAI."""

import json
import re
from concurrent.futures import ThreadPoolExecutor

import httpx
from pydantic import ValidationError

ECHECS = {
    401: "clé d'API refusée",
    402: "crédit d'API épuisé",
    403: "accès refusé par l'API",
    404: "modèle ou adresse introuvable",
    429: "limite de l'API atteinte",
}


class EchecIa(Exception):
    pass


def messages(consigne, texte, schema):
    attendu = f"{consigne}\n\nRéponds uniquement par un objet JSON conforme à ce schéma :\n{json.dumps(schema, ensure_ascii=False)}"
    return [{"role": "system", "content": attendu}, {"role": "user", "content": texte}]


def appeler(ia, conversation, schema):
    corps = {"model": ia["modele"], "messages": conversation, "temperature": 0.2}
    formats = [{"response_format": {"type": "json_schema", "json_schema": {"name": "reponse", "schema": schema}}}, {}]
    for format_reponse in formats:
        reponse = httpx.post(
            f"{ia['adresse'].rstrip('/')}/chat/completions",
            json=corps | format_reponse,
            headers={"Authorization": f"Bearer {ia['cle']}"},
            timeout=180,
        )
        if reponse.status_code != 400:
            break
    if reponse.is_error:
        raise EchecIa(ECHECS.get(reponse.status_code, f"erreur {reponse.status_code} de l'API"))
    return reponse.json()["choices"][0]["message"]["content"]


def par_api(ia):
    def generer(conversations, schema):
        with ThreadPoolExecutor(5) as equipe:
            return list(equipe.map(lambda conversation: appeler(ia, conversation, schema), conversations))

    return generer


def interne():
    import modal

    modele = modal.Cls.from_name("candidatures-modele", "Interne")()
    return lambda conversations, schema: list(modele.generer.starmap([(conversation, schema) for conversation in conversations]))


def interpreter(reponse, forme):
    objet = re.search(r"\{.*\}", reponse or "", re.S)
    try:
        return forme.model_validate_json(objet.group()) if objet else None
    except ValidationError:
        return None


def repondre(generer, consigne, textes, forme, schema=None):
    schema = schema or forme.model_json_schema()
    conversations = [messages(consigne, texte, schema) for texte in textes]
    objets = [interpreter(reponse, forme) for reponse in generer(conversations, schema)] if textes else []
    manquants = [rang for rang, objet in enumerate(objets) if objet is None]
    if manquants:
        secondes = generer([conversations[rang] for rang in manquants], schema)
        for rang, reponse in zip(manquants, secondes, strict=True):
            objets[rang] = interpreter(reponse, forme)
    return objets


def repondre_un(generer, consigne, texte, forme):
    objet = repondre(generer, consigne, [texte], forme)[0]
    if objet is None:
        raise EchecIa("réponse illisible du modèle")
    return objet


def decrire_image(generer, consigne, image, choix):
    schema = {"type": "object", "properties": {axe: {"type": "string", "enum": valeurs} for axe, valeurs in choix.items()}, "required": list(choix)}
    conversation = messages(consigne, [{"type": "image_url", "image_url": {"url": image}}], schema)
    lu = json.loads(re.search(r"\{.*\}", generer([conversation], schema)[0], re.S).group())
    return {axe: valeur for axe, valeur in lu.items() if valeur in choix.get(axe, [])}
