# Template Shuffle (Web · Medium)

A greeting-card web app that swaps adjacent character pairs in your input before
rendering it with Jinja2 — a self-inverse transformation that players must
reverse to land a working SSTI payload.

```
template-shuffle/
├── challenge/            # ← deploy this (public service)
│   ├── app.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── docker-compose.yml
├── solution/             # ← keep private
│   ├── solve.py
│   └── README.md
├── kona.yaml
└── README.md
```

## Run it

```bash
cd challenge
# set the real flag at deploy time (compose reads it from the environment)
export FLAG='Securinets{t3mpl4t3_5huffl3_55t1_m4st3r}'
docker compose up --build -d
# service on http://localhost:5000
```

To bake a specific flag into the image instead, edit the `ENV FLAG=` line in the
`Dockerfile` or pass `-e FLAG=...` to `docker run`.

## Verify

```bash
cd solution
python solve.py http://localhost:5000
# [+] Flag: Securinets{t3mpl4t3_5huffl3_55t1_m4st3r}
```

**Flag:** `Securinets{t3mpl4t3_5huffl3_55t1_m4st3r}`

> ⚠️ Only the `challenge/` folder is public. The `solution/` folder and the
> `flag` field in `kona.yaml` must stay in a private repo.
