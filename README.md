# Omar Shujaeih: portfolio

Personal site with a private dashboard at `/admin/`.

- Static page built with Vite. It is complete without JavaScript.
- Saved content and uploads live in Netlify Blobs. Until something is saved, the page uses `content/content.json`.
- Only the owner can edit: a password kept in Netlify, checked on the server.

## Run it

```bash
npm install
npm run dev
```

The dashboard opens locally in a trial view. Saving works on the live site.

Setup steps in Arabic: [SETUP.md](SETUP.md)

| Path | What it holds |
|---|---|
| `src/render.js` | The page's HTML |
| `src/style.css` | Colours, layout and motion |
| `admin/schema.js` | The fields the dashboard can edit |
| `content/content.json` | Built-in content |
| `netlify/functions/` | Sign-in, saving, uploads and serving pictures |

Fonts: Bricolage Grotesque and Inter, SIL Open Font License.
