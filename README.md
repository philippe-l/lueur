# Lueur

Un cube qui flotte. Cliquez une face : une goutte sonne et fait une ride. Chaque face est
un instrument — les sons se cumulent et continuent seuls. Un jouet génératif ambient,
contemplatif plutôt que performatif, dans l'esprit de *Bloom* (Eno / Chilvers).

<p align="center">
  <img src="docs/preview.png" alt="Lueur — cube génératif ambient en 3D, une face magenta scintillante de rides" width="720">
</p>

**▶ Démo live : https://philippe-l.github.io/lueur/**

## Contrôles

- **Clic sur une face** — déclenche une goutte sonore + une ride ; le son revient seul et s'estompe.
- **Espace + glisser** — fait tourner le cube.
- **Légende (en bas)** — chaque pastille ouvre le panneau d'une face pour la régler.

## Lancer en local

```bash
npm install
npm run dev      # serveur de dev Vite
npm run build    # build de production -> dist/
npm run preview  # sert le build localement
```

## Stack

Vite · React · TypeScript · [Three.js](https://threejs.org/) pour le rendu 3D ·
[Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API) pour la synthèse ·
Zustand pour l'état.

## Origine

Les premiers prototypes (un seul fichier HTML autonome chacun) sont conservés dans
[`reference/`](reference/) — ils retracent l'évolution du concept, de la nappe 2D au cube.

---

© Philippe Lacombe. Tous droits réservés.
