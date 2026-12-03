---
name: git-commit
description: Commit Mentorium Forge changes and push them to the project GitHub repository (origin = https://github.com/taaaniel/MentoriumForgeApp.git). Use when the user asks to commit, save work to git, or push/send changes to GitHub.
---

# git-commit

Commit and push this repository to **origin → https://github.com/taaaniel/MentoriumForgeApp.git**.

## 1. Verify the remote
```bash
git remote get-url origin
```
- If `origin` is missing: `git remote add origin https://github.com/taaaniel/MentoriumForgeApp.git`.
- If `origin` points anywhere else: stop and ask the user. Never silently re-point it.

## 2. Coordinate
- Only one Claude session/agent runs git at a time. If other sessions or agents are editing the repo, ask them to pause and wait until their files are in a consistent state.

## 3. Review what will be committed
```bash
git status --short
git diff --stat
```
- Never commit secrets or local-only files: `.env*`, `*.key`, `*.p8`, `*.p12`, `*.jks`, `.claude/settings.local.json`, `.claude/claude-code-chat-images/`, `node_modules/`, `.expo/`, `storybook-static/`, `expo-env.d.ts` (all in `.gitignore`). If one shows up as untracked, stop and warn the user.
- Stage explicitly (`git add <paths>` or `git add -A` after checking the status list) — no surprise files.

## 4. Gate
```bash
npm run check   # typecheck + lint + unit tests
```
If it fails, do not commit; report the failure to the user (or commit only if the user explicitly says to commit anyway, and say so in the message body).

## 5. Commit
- Branch: commit on the current branch. `main` is the default branch of this repo; for feature work prefer a branch `feature/<short-name>` unless the user asked to commit to `main`.
- Message: imperative summary ≤ 72 chars, optional body listing notable changes, then the attribution lines from the current system reminder (if any).
- Use a heredoc so formatting survives:
```bash
git commit -F - <<'EOF'
Summary line

Body.
EOF
```

## 6. Push
```bash
git push -u origin <branch>
```
- Never `--force` / `--force-with-lease` unless the user explicitly asks.
- If the push is rejected because the remote has commits you do not have, run `git fetch origin` and show the user the difference; do not rebase or merge their history without asking.
- If authentication fails, tell the user (they may need `gh auth login` or a credential helper); never put tokens in the remote URL or in files.

## 7. Report
Commit hash, branch, pushed yes/no, remote URL, and anything skipped.
