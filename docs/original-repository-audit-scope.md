# Original repository audit scope and findings

**Purpose:** record what was checked during private core extraction and what remains unverified. This is not a security certification.

## Repository topology observed

Source repository: `koottraders/koottraders`.

- Default branch: `main`.
- Default-branch GitHub tree: 188 entries, including application source, frontend assets, migrations, deployment workflows and Wrangler configuration.
- Branch refs: 349.
- Tag refs: 0.
- Default-branch commit listing: 543 commits (six pages: five pages of 100 and a final page of 43).
- The repository contains 16 GitHub Actions workflow files, seven D1 migration files, and three Wrangler configuration files in the observed default-branch tree.
- The source repository also contains production deployment workflows and application/account/communications/MT5-related paths. These were excluded from the core extraction.

Core repository: `koottraders/koottraders-core`.

- Private repository, separate history.
- Main contains two squash-merged extraction commits at the time of this record.
- Main has no tag refs.
- The GitHub branch metadata reported `protected: false` for main at the time of inspection.
- No license file is present; `package.json` remains `private: true`.

## Targeted staged-tree checks

The staged core tree contains ten source modules and ten standalone Node test files. The source modules use only local relative imports or Node built-ins; there are no external runtime package imports in the extracted source modules.

A targeted text-pattern scan of the staged source and test files found:
- No PEM private-key header.
- No AWS access-key pattern.
- No GitHub token pattern.
- No OpenAI-style secret-key pattern.
- No credential-bearing URL in source modules.
- Two credential-bearing URL matches in tests are deliberately fake fixtures (`user:password@example.com` and `user:pass@example.com`) used to verify URL rejection.

This is a narrow static pattern check, not a substitute for Gitleaks/TruffleHog or a complete secret scan. It cannot prove the absence of unknown token formats, secrets in Git objects, binaries, Actions artifacts/logs, caches, LFS objects, or other refs.

## Explicit exclusions

The extraction does not include:
- `src/worker.js`, frontend UI, public assets or application shell.
- Wrangler files, Cloudflare workflows, D1 migrations or production identifiers.
- Auth/account/session/admin, journal, communications or KOOTMEET code.
- MT5 bridge or broker execution code.
- Proprietary SBT methodology and application-specific decision engine.
- Production records, market-data archives, user data, logs, backups, environment files or credentials.

The source repository's deployment configuration contains infrastructure-specific information; none of those configuration files were copied.

## Incomplete audit items

The complete audit is **not complete**. Specifically:
1. All 349 source branch refs have not been independently scanned.
2. All 543 default-branch commits and the additional branch-reachable Git objects have not been scanned with a dedicated secret scanner.
3. LFS objects, Actions artifacts/logs, caches, release assets, deployment logs and external integrations have not been exhaustively audited.
4. Ownership, copyright provenance, generated-code provenance and third-party license clearance for every copied line have not been independently established.
5. Current provider terms and series-specific data rights have not received legal review.
6. Branch protection and repository rules are not enabled on core main.

## Required before public visibility

- Obtain a full clone of the original private repository with all refs and tags.
- Run a dedicated secret scanner across all refs and Git history; inspect findings and rotate any exposed credentials.
- Review LFS, Actions artifacts/logs, release assets and external deployment/integration configuration.
- Complete ownership, third-party and provider-term legal review.
- Enable branch protection/rulesets, require CI, and review workflow permissions.
- Select and add a license only after owner confirmation.
- Obtain explicit owner approval for the visibility change.

Until every required gate is completed, keep both repositories private. Do not treat the passing core CI or the targeted staged-tree scan as public-release clearance.
