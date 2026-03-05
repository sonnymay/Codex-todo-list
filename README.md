# Quest Log

RPG-themed To-Do List web app built with React + Vite + Tailwind.

## Run locally

```bash
npm install
npm run dev
```

Create `.env` with:

```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

If you prefer the term "publishable key", the app also accepts:

```bash
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

> Avoid spaces around `=` in env files. For example: `export GEMINI_API_KEY=...` (not `export GEMINI_API_KEY = ...`).

## Portrait generation script

`generate_portraits.py` creates and uploads 1,800 portraits to Supabase Storage bucket `character-portraits`.

Required env vars:

- `GEMINI_API_KEY`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_KEY`

Run:

```bash
python3 generate_portraits.py
```


## Security notes

- Never commit real API keys or Supabase service-role keys to Git.
- If a key was shared in chat or committed accidentally, rotate it immediately in the provider dashboard.
