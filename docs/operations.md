# Operations: from a change to production

```mermaid
flowchart LR
  BR["Branch"] --> PR["Pull request<br/>Conventional Commit title"]
  PR --> CI{"CI<br/>check, licensing"}
  CI -->|"squash-merge"| MAIN["main"]
  MAIN --> RP["release-please<br/>updates the release PR"]
  RP --> RPR["Release PR<br/>next version, changelog"]
  RPR -->|"merge"| TAG["Tag vX.Y.Z<br/>GitHub release"]
  TAG --> DEP["Deploy workflow<br/>test, build, test site"]
  DEP --> CF["Cloudflare Worker 'domsem'<br/>formedparents.org"]
```

## Changing the repository

- `main` is protected by a ruleset: every change arrives through a pull request; force-pushes and deleting `main` are blocked; nobody bypasses it. No approval is required, so a maintainer can merge their own pull request.
- Squash is the only merge method. The squash commit takes the pull request's title as its message title and the pull request's body as its description. Merged branches are deleted.
- Pull request titles and commit messages are [Conventional Commits](https://www.conventionalcommits.org/). The type decides the next version; the README defines which changes are breaking. Footers in a pull request's body are part of the squash commit, so a `BREAKING CHANGE:` line there makes a major release.

## Continuous integration (`.github/workflows/ci.yml`)

Runs on every pull request and every push to `main`.

| Job | Steps |
|---|---|
| `check` | install with the locked dependencies; validate; type-check; test; build (with full git history, for last-changed dates); test the built site; check accessibility in headless Chrome; `wrangler deploy --dry-run` |
| `licensing` | `reuse lint`: every file has a licence and copyright declaration |

CI is not a required status check, because pull requests opened by release-please with the default token do not start workflows, so a required check would block every release pull request. Making it required needs release-please to run with a GitHub App or fine-grained token.

## Releases (`.github/workflows/release-please.yml`)

```mermaid
sequenceDiagram
  participant M as main
  participant RP as release-please
  participant GH as GitHub
  participant D as Deploy workflow
  participant CF as Cloudflare
  M->>RP: push (squash commit)
  RP->>GH: open or update release PR (version, CHANGELOG.md)
  Note over GH: Maintainer merges the release PR
  M->>RP: push (release commit)
  RP->>GH: tag vX.Y.Z, publish GitHub release
  RP->>D: call with tag vX.Y.Z
  D->>D: check tag, test, build, test site
  D->>CF: wrangler deploy --tag vX.Y.Z
```

- Configuration: `release-please-config.json` (one package at the root, `node` release type, plain `vX.Y.Z` tags, breaking changes bump the minor version before 1.0.0) and `.release-please-manifest.json` (the current version).
- The version lives in the root `package.json`; the changelog in `CHANGELOG.md`. Neither is edited by hand.
- The deploy runs as a job of the release workflow, not on a tag-push trigger, because tags created with the default `GITHUB_TOKEN` do not start other workflows.

## Deployment (`.github/workflows/deploy.yml`)

- Deploys a **release tag only**: it refuses any input that is not `vX.Y.Z`, checks out that tag, runs the tests, builds, tests the built site, then runs `wrangler deploy` with the tag as the Cloudflare version tag.
- Runs in the `production` environment, one deployment at a time.
- **Redeploy or roll back:** run *Deploy* by hand (Actions > Deploy > Run workflow) with any earlier tag. The site's footer and `/version.json` then show that release and its commit.
- Pushing to `main` never deploys.

Secrets (repository): `CLOUDFLARE_API_TOKEN`, from the "Edit Cloudflare Workers" template, scoped to the account and the `formedparents.org` zone; `CLOUDFLARE_ACCOUNT_ID`.

## Cloudflare

- Worker **`domsem`**, configured in `apps/web/wrangler.jsonc`: static assets from `dist/`, no `main` script, `formedparents.org` as a custom domain, `workers.dev` URL enabled, preview URLs disabled.
- Requests to static assets are free and unlimited, so traffic, including attack traffic, does not change the bill. Keep it that way: see [architecture.md](architecture.md#hosting-and-cost).
- Dynamic services are deployed separately, never as a script in front of these assets: the parents network (`domsem-network`) lives in its own repository and Workers. A spending limit or failure there cannot affect this site.

## Local work

```sh
pnpm install
pnpm dev                                         # live development server (Astro), http://localhost:4321
pnpm build && pnpm test:site && pnpm test:a11y   # what CI and deploy run
pnpm --filter @domsem/web preview [--port N]     # serve dist/ through Wrangler with real headers and redirects (default port 8787)
pnpm --filter @domsem/web check:deploy           # wrangler deploy --dry-run
pnpm screenshots [--base URL] [--out DIR] [--first-screen] [path ...]
pnpm new-id [count]                              # new unit ids
pnpm edition <edition-id> <output.md>            # compile an edition to one file
node apps/web/scripts/legacy-pages.ts <dir>      # build the old site's forwarding pages
```

- `pnpm dev` may detach and print the process id it runs as; stop it with that id.
- `pnpm screenshots` drives a Chromium-based browser (one of `chromium`, `chromium-browser`, `google-chrome` on `PATH`, or `CHROME` set to its path) against a running site, by default `http://127.0.0.1:8787`. It renders each path at 390×844 (phone, touch), 820×1180 (tablet, touch) and 1280×900 (desktop), and writes screenshots to `screenshots/` (git-ignored); `--first-screen` captures only what a reader sees on opening the page. Without paths it renders the home page, a stage, a unit and search.
- `pnpm test:a11y` serves `dist/` itself and needs the same browser; see [accessibility.md](accessibility.md).

`origin` may be an SSH remote; pushing over HTTPS with the GitHub CLI's credentials works without SSH keys:

```sh
git -c credential.helper= -c credential.helper='!gh auth git-credential' push https://github.com/cyharyanto/domsem.git <branch>
```

## Retiring the old site

The v0.1 Jekyll site at `cyharyanto.github.io/domsem` is served by GitHub Pages from the frozen `legacy-site` branch, so changes to `main` do not affect it. Once formedparents.org serves a release:

1. Update `legacy-site` so each old page carries a notice linking to its new address (prepared as a commit on top of `legacy-site`). The old site keeps working, with directions.
2. When ready to retire it, set Settings > Pages > Source: **GitHub Actions**.
3. Run *Legacy URL redirects* (`.github/workflows/legacy-pages.yml`). It publishes a page per old URL that forwards to its new address on formedparents.org and names that address as canonical, so search engines transfer the old URLs.
