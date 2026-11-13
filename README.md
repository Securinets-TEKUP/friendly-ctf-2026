# rCTF challenge author kit

This folder contains two Konata templates and local scripts for creating
challenges. It does not contain CI/CD configuration.

```text
challenges/
├── templates/
│   ├── static/
│   └── dynamic/
└── scripts/
    ├── new-challenge.sh
  ├── validate.py
    └── gen-port.py
```

## Requirements

- Python 3.12+
- `kona`
- PyYAML for validation:

  ```bash
  python3 -m pip install pyyaml
  ```

- An rCTF team token exported as `RCTF_TEAM_TOKEN` when syncing.

## Create a challenge

Run the generator from the repository root:

```bash
./scripts/new-challenge.sh static rev hello-rev
./scripts/new-challenge.sh dynamic web dummy-web
```

The destination is `<category>/<slug>`. Use lowercase letters, digits, and
dashes for both values. Keep the slug unchanged after release because Konata
uses the path to identify the challenge.

## Static template

Use `static` for a challenge solved from downloadable files. The template
contains:

- `kona.yaml` with a shared static flag;
- `handout/` for player files;
- `solution/` for private author notes.

Only files listed under `attachments` are shipped to players. Never list
`solution/`, and never put the real flag in the handout.

The template contains `EDIT` and `KEEP` comments. `EDIT` marks values authors
normally change. `KEEP` marks structure required by Konata or the Docker
instancer; change it only when you understand the corresponding deployment
effect.

## Dynamic template

Use `dynamic` for anything that needs a live service. Each team receives a
container and a different flag. The Docker instancer injects:

```text
RCTF_FLAG
RCTF_FLAGS
```

The service must declare these variables in `instancerConfig.config.services`
and read `RCTF_FLAG` at runtime. Existing containers do not receive changes;
sync the challenge and start a new instance after edits.

The template is web-shaped by default:

- container port `8080`;
- endpoint kind `https`;
- host prefix from the challenge slug.

The dynamic template also contains `EDIT` and `KEEP` comments. Authors usually
edit the name, author, description, scoring, flag base, application files,
container port, endpoint kind, and endpoint title. Keep the dynamic flag
provider, `RCTF_FLAG` environment mapping, image-name alignment, and hardened
runtime settings.

For a TCP/TLS challenge such as the forensics quiz, change the service port and
endpoint together:

```yaml
expose:
  - "8998"
...
expose:
  - kind: tcp-ssl
    hostPrefix: __SLUG__
    containerName: app
    containerPort: 8998
    shouldDisplay: true
    title: TCP challenge
```

Use `ncat --ssl <hostname> 8998` for TCP/TLS instances. Do not add a
`docker-compose.yml` for server deployment; the runtime definition belongs in
`instancerConfig`.

## Validate and sync

From the repository root:

```bash
python3 scripts/validate.py
export RCTF_TEAM_TOKEN='your-team-token'
kona sync --challenge-path web/web-starter
```

Before syncing, replace all `__REPLACE_ME__` values, add handout files, and
test a dynamic image locally. The validator checks YAML, flags, attachments,
Dockerfiles, dynamic flag delivery, and duplicate challenge identifiers.

## Generate an unused port

From the repository root, scan every `kona.yaml` and generate one port unused
by both the challenge manifests and the local host:

```bash
python3 scripts/gen-port.py
```

The script prints only a randomly selected port between `8000` and `65535`.

The check tests binding to `0.0.0.0`, so it detects ports already claimed by
host processes or Docker-published containers. Change the host mapping only;
keep the challenge's internal `containerPort` unchanged unless the service
itself listens on a different port.

## Safety rules

- Keep the repository private when it contains flags or solutions.
- Never commit tokens, registry passwords, or live secrets.
- Never mount `/var/run/docker.sock` in a challenge.
- Do not use `privileged`, host networking, host mounts, or fixed public ports.
- Keep dynamic services non-root, read-only, resource-limited, and with dropped
  capabilities unless the challenge genuinely requires a documented exception.
