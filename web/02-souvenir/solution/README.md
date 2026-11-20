# Challenge 2 — Souvenir (Solution, private)

**Category:** Web · **Difficulty:** Medium
**Flag:** `Securinets{p0stc4rd_ssrf_127_1_tr1ck}`

## The feature

Postcard lets you attach a destination photo by URL. The server fetches the URL
itself (classic SSRF surface) and shows you the bytes it got back.

## The filter

The dev "blocked internal addresses" with a denylist of exact spellings:

```
localhost, 127.0.0.1, 0.0.0.0, ::1, [::], ::
```

Any of those is rejected with "internal addresses are not allowed."

## The bypass

There is an internal metadata service on `127.0.0.1:8081` serving the flag at
`/flag`. The denylist only blocks the *literal* string `127.0.0.1` — but the
Linux resolver expands the shorthand **`127.1`** to `127.0.0.1`. It is not on the
list, so it sails through:

```
http://127.1:8081/flag
```

Other encodings of loopback work too (decimal `2130706433`, hex `0x7f.1`,
octal `0177.0.0.1`), but `127.1` is the simplest intended answer.

## Steps

```bash
# blocked
curl -s http://<host>:<port>/ -d 'url=http://127.0.0.1:8081/flag'   # -> not allowed

# bypass
curl -s http://<host>:<port>/ -d 'url=http://127.1:8081/flag' | grep -o 'Securinets{[^}]*}'
```

Or run the solver:

```bash
python solve.py http://<host>:<port>
```

## Teaching point

Denylisting string spellings of loopback is not SSRF protection. `127.1`,
decimal, hex, octal, and IPv6 forms all point at localhost. Validate by
resolving the host and checking the *resulting IP* against private ranges —
don't pattern-match the string.

## Note for organizers

The flag is read from `RCTF_FLAG` at runtime, so dynamic (`tail`) flags work.
The internal service binds `127.0.0.1:8081` inside the same container — no second
container and no IPv6 required, so it is robust on a stock Docker/rCTF host.
