"""Vérifications des contrôles de texte."""

import pytest

from serveur.textes import appuye


@pytest.mark.parametrize(
    ("ligne", "attendu"),
    [
        ("J'ai nettoyé et rapproché trois fichiers de ventes avec Python (pandas) et SQL.", True),
        ("Les séances portaient sur des exercices et des révisions ciblées.", False),
        ("Aucun outil spécifique n'a été mentionné pour cette activité.", False),
    ],
)
def test_une_reecriture_s_appuie_sur_le_cv(ligne, attendu):
    cv = "Nettoyage et rapprochement de 3 fichiers de ventes avec Python (pandas) et SQL. Accompagnement de 8 lycéens, une séance par semaine."
    assert appuye(ligne, cv) is attendu
