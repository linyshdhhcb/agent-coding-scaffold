# Content and mechanism provenance

| Input | Local product module | Decision |
|---|---|---|
| ECC rule hierarchy, language scopes and catalog tests | packs, context, CLI integration tests | Independently worded rules and scoped selection |
| Agent OS standards index | packages/core/src/generate | Build one deterministic rule index from the selected packs |
| Superpowers verification-before-completion and task-done | verify, workflows | Require fresh evidence; retain open blockers |
| Spec Kit presets and update integration fixture | catalog, update | Validate identifiers, compare actual disk state before applying |
| BMAD review and customization gates | architecture workflow | Separate review of contract impacts from tool outcomes |
| BMAD Game Dev Studio engine guidance | engine packs | Pin engine and export target; distinguish content from engine verification |
| ArchUnit examples and Maven verification | both Java templates | Formal Maven dependency; own executable assertions |

The root upstreams.lock.json records seven local HEADs, reviewed paths and integration decisions. remote-revisions.json records the six independently cross-checked sets of GitHub blobs. Upstream installers, global hooks, model sessions and parallel review automations are excluded.
