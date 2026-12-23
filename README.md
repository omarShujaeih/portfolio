# Omar Shujaeih: portfolio

Personal site with a private dashboard at `/admin/`.

- Static page built with Vite. It is complete without JavaScript.
- Content comes from Supabase when connected, otherwise from `content/content.json`.
- Only the owner can edit: row level security in `supabase/schema.sql`.

## Run it

```bash
npm install
npm run dev
```

Setup steps in Arabic: [SETUP.md](SETUP.md)

| Path | What it holds |
|---|---|
| `src/render.js` | The page's HTML |
| `src/style.css` | Colours, layout and motion |
| `admin/schema.js` | The fields the dashboard can edit |
| `content/content.json` | Built-in content |
| `supabase/schema.sql` | Tables, permissions and file storage |

Fonts: Bricolage Grotesque and Inter, SIL Open Font License.
