# Portfolio — Pol Serrano Aromí

....

## Publicaciones de LinkedIn

La sección "Lo último que he publicado" lee `data/posts.json`. Para añadir una publicación, copia el enlace de LinkedIn y añade una entrada:

```json
{ "url": "https://lnkd.in/...", "date": "2026-12-09", "text": "Texto corto", "image": "assets/projects/...webp", "imageWidth": 1200, "imageHeight": 742 }
```

Se muestran las 6 más recientes. LinkedIn no permite leer las publicaciones de un perfil personal desde una web estática, por eso se mantiene a mano.

## Idiomas y contador

Los textos están en `i18n.js` (es, en, ca). El HTML lleva el castellano para que funcione sin JavaScript. El contador de visitas usa un servicio público de contadores y solo suma en `polserrano.github.io`, una vez por sesión.
