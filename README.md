# Candidatures

Plateforme qui rapproche une personne et des offres de stage, d'alternance ou d'emploi, puis prépare un CV adapté à chaque offre. L'administrateur ouvre un espace par personne et lui envoie un lien personnel.

## Fonctions

- **Offres** : affinité sur 100 avec le parcours, points forts et points à vérifier, suivi des candidatures.
- **CV** : import d'un PDF à l'identique, éditeur, 60 thèmes, export PDF et Word, version adaptée à chaque offre.
- **Parcours** : récit écrit ou dicté en français ou en anglais, rangé en informations courtes. Un espace peut naître d'un récit, sans CV.
- **Contacts** : personnes de la même entreprise, à moins de 50 km du poste, avec la preuve de leur lien avec l'offre.
- **Agents d'IA** : accès par MCP ou par simples requêtes, avec une clé par personne, pour lire les offres, retoucher un CV et garder la trace des formulaires rencontrés.

## Fonctionnement

1. **Collecte** : relevé des intitulés chaque nuit, puis lecture lente du contenu des annonces, une page par seconde et par site.
2. **Index** : chaque phrase d'annonce devient un vecteur, calculé une seule fois et réutilisé par toutes les recherches.
3. **Note** : cinq critères calculés sans modèle de langage.
4. **Textes** : le modèle de langage met le CV en forme, puis écrit le profil et le message des offres les plus proches. Le code retire les phrases qui contiennent un chiffre absent du parcours et de l'annonce.

| Critère | Poids |
| --- | --- |
| Missions | 30 |
| Compétences | 25 |
| Niveau d'études | 15 |
| Anglais | 15 |
| Lieu | 15 |

## Technique

- **Hébergement** : [Modal](https://modal.com), facturé à l'usage, arrêt automatique entre deux demandes.
- **Serveur** : Python 3.13, FastAPI, fichiers JSON et SQLite sur un volume Modal.
- **Site** : React, TypeScript, Vite, Tailwind.
- **Sens des textes** : Granite Embedding 97M multilingue, sur processeur. Carte L4 pour l'indexation seulement.
- **Rédaction** : Gemma 4 26B en 4 bits sur une carte L4, arrêtée après 30 secondes sans demande, ou toute API compatible OpenAI.
- **Dictée** : Parakeet TDT 0.6B v3 sur processeur.

## Installation

Prérequis : un compte Modal, Python 3.13 et Node.js. Pour ouvrir l'accès à Modal :

```bash
pip install modal cryptography
modal setup
```

Création des deux clés, celle de l'administrateur et celle qui chiffre les accès enregistrés :

```bash
CLE_ADMIN=$(python -c "import secrets; print(secrets.token_urlsafe(32))")
CLE_COFFRE=$(python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())")
modal secret create candidatures-acces CLE_ADMIN="$CLE_ADMIN" CLE_COFFRE="$CLE_COFFRE"
echo "$CLE_ADMIN"
```

La clé affichée est à conserver : elle ouvre la page d'administration, à l'adresse affichée par Modal suivie de `/admin#CLE_ADMIN`.

Construction du site et mise en ligne :

```bash
cd web && npm ci && npm run build && cd ..
modal run modele.py::telecharger
modal deploy modele.py
modal deploy plateforme.py
```

Les deux lignes `modele.py` sont inutiles avec une API externe, à régler dans la page « Modèle d'IA ». Le premier relevé des offres se lance dans la page « Plateformes », avec « Relever maintenant ».

## Vérifications

Sous Linux :

```bash
pip install pytest numpy fastapi python-multipart pypdf httpx cryptography mcp pypdfium2 pillow
python -m pytest essais
```

Style du code : `ruff` pour Python, `biome` et `oxlint` pour TypeScript.

## Dossiers

| Emplacement | Contenu |
| --- | --- |
| `plateforme.py` | Travaux Modal du site, de la collecte et des agents |
| `modele.py` | Modèle de rédaction |
| `serveur/` | Règles, recherche, notes et routes |
| `serveur/agent/` | Outils ouverts aux agents d'IA |
| `web/src/import/` | Reproduction d'un CV à partir de son PDF |
| `web/src/components/` | Pages et éditeur |
| `essais/` | Tests, avec des personnes fictives |
| `catalogue.py`, `importer.py` | Outils du premier prototype |

## Données personnelles

Les CV, les contacts et les clés restent sur le volume et dans les secrets Modal, hors de ce dépôt. Chaque lien ouvre un seul espace. Les traces de formulaires gardent les questions posées, sans les réponses de la personne.

## Limites

- Certains sites ne laissent lire que l'intitulé des offres.
- Les CV très graphiques sont repris en partie : 83 à 88 % des mots bien placés sur trois modèles d'essai.
- L'export Word perd la photo ronde et les barres de niveau.
- Dictée : 4,7 % de mots faux en français et 5,2 % en anglais sur le jeu de test FLEURS.

## Licences des ressources

Polices : `web/src/polices/LICENCES.txt`. Icônes : `web/src/icones/LICENCE.txt`.
