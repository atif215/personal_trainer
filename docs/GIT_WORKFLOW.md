# Git Workflow Guide

## Branch Strategy

This project follows a modified Git Flow branching strategy.

### Branch Types

#### 1. **main** (Production)
- **Purpose:** Production-ready code
- **Protection:** Requires PR review and CI/CD passing
- **Deployment:** Automatically deployed to production
- **Tag:** Semantic versioning (v1.0.0)

#### 2. **dev** (Development)
- **Purpose:** Integration branch for features
- **Protection:** Requires PR review and CI/CD passing
- **Source:** Features merge here before main
- **Deployment:** Automatically deployed to staging

#### 3. **feature/<name>** (Feature Development)
- **Naming:** `feature/auth-login`, `feature/payment-integration`
- **Source:** Branch from `dev`
- **Target:** Merge back to `dev` via PR

#### 4. **bugfix/<name>** (Bug Fixes)
- **Naming:** `bugfix/login-validation`, `bugfix/session-booking`
- **Source:** Branch from `dev`
- **Target:** Merge back to `dev` via PR

#### 5. **hotfix/<name>** (Production Hotfixes)
- **Naming:** `hotfix/payment-failure`, `hotfix/auth-crash`
- **Source:** Branch from `main`
- **Target:** Merge to both `main` and `dev`
- **Tag:** Patch version bump

## Workflow Steps

### Starting a New Feature

```bash
# 1. Ensure dev is up to date
git checkout dev
git pull origin dev

# 2. Create feature branch
git checkout -b feature/your-feature-name

# 3. Make changes and commit
git add .
git commit -m "feat: description of changes"

# 4. Push to remote
git push -u origin feature/your-feature-name

# 5. Create Pull Request on GitHub/GitLab
# - Target: dev
# - Add description and link issues
```

### Code Review & Merge

```bash
# 1. PR must pass:
#    - All CI/CD checks (ESLint, tests, build)
#    - At least one approval
#    - No conflicts with target branch

# 2. Maintainer merges (squash recommended)
# 3. Delete feature branch
git branch -d feature/your-feature-name
git push origin --delete feature/your-feature-name
```

### Releasing to Production

```bash
# 1. Create release branch from dev
git checkout -b release/v1.1.0

# 2. Update version numbers in package.json
# 3. Update CHANGELOG.md
# 4. Commit: "chore: release v1.1.0"

# 5. Create PR to main
# 6. After merge to main, tag:
git checkout main
git pull origin main
git tag -a v1.1.0 -m "Release version 1.1.0"
git push origin v1.1.0

# 7. Merge back to dev:
git checkout dev
git pull origin dev
git merge main
git push origin dev
```

### Emergency Hotfix

```bash
# 1. Create hotfix from main
git checkout main
git pull origin main
git checkout -b hotfix/critical-bug

# 2. Fix and test
# 3. Commit: "fix: critical bug description"

# 4. Create PR to main
# 5. After merge, tag patch version:
git checkout main
git pull origin main
git tag -a v1.0.1 -m "Hotfix v1.0.1"
git push origin v1.0.1

# 6. Merge to dev:
git checkout dev
git pull origin dev
git merge main
git push origin dev
```

## Commit Message Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types
- **feat:** New feature
- **fix:** Bug fix
- **docs:** Documentation changes
- **style:** Code formatting (no logic changes)
- **refactor:** Code restructuring
- **perf:** Performance improvements
- **test:** Adding/updating tests
- **chore:** Build, dependencies, tooling

### Examples
```bash
git commit -m "feat(auth): implement JWT authentication"
git commit -m "fix(payment): resolve Stripe integration issue"
git commit -m "docs: update API documentation"
git commit -m "test: add unit tests for auth service"
```

## Branch Protection Rules

### For `main` branch:
- ✅ Require pull request reviews (minimum 2)
- ✅ Require status checks to pass (CI/CD)
- ✅ Require branches to be up to date
- ✅ Dismiss stale reviews on push
- ✅ Restrict who can push to main (admins only)

### For `dev` branch:
- ✅ Require pull request reviews (minimum 1)
- ✅ Require status checks to pass (CI/CD)
- ✅ Require branches to be up to date

## CI/CD Integration

All branches run:
- **ESLint:** Code quality
- **Jest:** Unit tests
- **Prettier:** Code formatting check
- **Build:** Compilation verification

PRs cannot merge until all checks pass.

## Rebase vs Merge

- **Feature → Dev:** Use squash merge to keep history clean
- **Release → Main:** Use regular merge to preserve release commits
- **Hotfix → Main & Dev:** Use regular merge for traceability

## Tagging Strategy

```bash
# Format: vMAJOR.MINOR.PATCH
v1.0.0      # Initial release
v1.0.1      # Hotfix/patch
v1.1.0      # Minor feature release
v2.0.0      # Major breaking changes
```

Annotated tags for releases:
```bash
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
```

## Quick Reference

| Task | Command |
|------|---------|
| Start feature | `git checkout -b feature/name` |
| Sync with dev | `git pull origin dev` |
| View branches | `git branch -a` |
| Delete local branch | `git branch -d branch-name` |
| Delete remote branch | `git push origin --delete branch-name` |
| Rebase on dev | `git rebase origin/dev` |
| Squash last N commits | `git rebase -i HEAD~N` |

