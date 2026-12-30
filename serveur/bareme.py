"""Poids des cinq critères dans l'affinité, sur 100. Les mêmes que dans `lib/donnees.ts`."""

POIDS = (30, 25, 15, 15, 15)


def totaliser(notes):
    return sum(note * poids for note, poids in zip(notes, POIDS, strict=True)) / 4
