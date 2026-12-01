# Fork memory — moskoweb/9router

Notes for agents/maintainers working on this fork, specific to decisions made
here that are not part of upstream (`decolua/9router`) and would otherwise
get re-litigated every session.

## Release/versioning convention

Goal: `master` and the `:latest` GHCR image should always reflect "upstream's
most recent merged release + our fork-only changes" — not a fork-invented
version number that drifts from upstream's numbering.

Two cases when publishing a release (tag + `docker-publish.yml` CI run):

1. **Just merged a new upstream version** (e.g. merged `decolua/9router` up
   through their `v0.5.130`): tag with that exact plain version, e.g.
   `v0.5.130`. No suffix. This is a real "this is upstream 0.5.130, as built
   by us" release.

2. **Fork-only change, no new upstream merge since the last release** (e.g.
   a Docker/compose fix, a version-bump-only commit): tag with the same base
   version plus a sequential suffix, **no leading zero**: `v0.5.130-1`,
   `v0.5.130-2`, `v0.5.130-3`, ...

   - Format is `-N`, not `-00N` / `-moskoweb.N`. Checked directly against the
     validation in `.github/workflows/docker-publish.yml` (step
     `Validate tag and package versions`): purely-numeric prerelease
     identifiers with a leading zero are rejected by semver and by that
     workflow's own check. `-1`, `-2`, `-10` are accepted; `-01`, `-002` are
     not.
   - A tag with any `-suffix` is treated as a prerelease by the workflow's
     `promoteLatest` logic and will **not** retag `:latest` automatically.
     If you need `:latest` to move anyway, trigger the workflow manually
     (`workflow_dispatch` input `promote_latest: true`) pointing at that
     existing tag/release instead of re-running the whole build.

Before tagging, always:
```bash
git fetch upstream
git show upstream/master:package.json | grep version   # confirm their current version
```
and set `package.json` + `cli/package.json` to match whichever of the two
cases above applies — the workflow hard-fails if either file's `version`
does not exactly equal the pushed tag (stripped of the leading `v`).

### Why not just reuse upstream's exact version number as a plain tag every time

Tried this once (wanted `v0.5.123` identical to upstream's own `v0.5.123`
tag, pointing at our commit instead of theirs). Problem: a tag name can only
point at one commit in a given repo. If upstream's original `v0.5.123` tag
already exists locally/remotely pointing at their commit, you cannot also
have a second tag of the exact same name pointing at a different commit
without deleting/overwriting the first — and even where that is technically
possible, the same version number would then mean two different things
depending on which repo someone is looking at. The `-N` suffix is the
semver-correct way to say "this is that version, built again with our
changes on top" without the ambiguity.

### History of this repo's actual tags (for context, not to be repeated)

- `v0.5.123` — upstream's own tag, present locally, never pushed to our
  `origin` (points at upstream's raw merge-base commit, no fork changes).
- `v0.5.123-moskoweb.1` — our first attempt at a fork release tag. Valid and
  published successfully to GHCR, but used `-moskoweb.1` instead of `-1`,
  and being a prerelease tag meant `:latest` was not promoted automatically.
  Superseded — do not reuse this suffix style.
- `v0.5.124` — current published release as of this writing. Plain version
  (not literally upstream's current version — see note above about picking
  the fork version relative to whatever upstream version was last merged),
  `:latest` promoted successfully, `docker-compose.yml` points at `:latest`.

## Docker / GHCR

- We publish to `ghcr.io/moskoweb/9router` only. `docker-publish.yml`'s own
  `publish_dockerhub` output is `github.repository == "decolua/9router"`, so
  on this fork it is always `false` — Docker Hub is never touched, no
  workflow edits needed for that.
- `docker-compose.yml` has both `image: ghcr.io/moskoweb/9router:latest`
  (what `docker compose pull`/`up` uses when present) and a `build:` block
  (what `docker compose build`/`up --build` uses to build from the local
  `Dockerfile` instead). Keep both working — someone may use either path.
- Verify a publish is real before trusting it, don't just trust the CI
  summary: `docker manifest inspect ghcr.io/moskoweb/9router:<tag>` should
  list both `linux/amd64` and `linux/arm64`; `docker pull` the tag fresh
  (no local cache) and smoke-test with `docker compose up -d` + curl
  `/api/health`.

## Upstream remote

`git remote add upstream https://github.com/decolua/9router.git` is already
configured. Use `git fetch upstream` before any merge/version decision.
