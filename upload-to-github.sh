#!/usr/bin/env bash

# Git calls this same file as a credential helper. The token stays in the
# parent process environment and is never written into this script or remote.
if [[ "${UPLOAD_GITHUB_ASKPASS:-}" == "1" ]]; then
  case "${1:-}" in
    *Username*|*username*) printf '%s\n' 'x-access-token' ;;
    *) printf '%s\n' "${GITHUB_ACCESS_TOKEN:-}" ;;
  esac
  exit 0
fi

set -Eeuo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
DEFAULT_REMOTE="https://github.com/kanade980501-hub/bilinguo-ai.git"

cd "$PROJECT_DIR"

cleanup() {
  unset GITHUB_ACCESS_TOKEN UPLOAD_GITHUB_ASKPASS GIT_ASKPASS GIT_TERMINAL_PROMPT
}
trap cleanup EXIT

on_error() {
  local exit_code=$?
  printf '\n上傳未完成（錯誤碼 %s）。請保留上方錯誤訊息後再執行一次本腳本。\n' "$exit_code" >&2
  exit "$exit_code"
}
trap on_error ERR

prompt_default() {
  local label=$1
  local default_value=$2
  local answer

  printf '%s [%s]: ' "$label" "$default_value" >&2
  IFS= read -r answer
  printf '%s' "${answer:-$default_value}"
}

confirm() {
  local question=$1
  local answer

  printf '%s [y/N]: ' "$question" >&2
  IFS= read -r answer
  case "$answer" in
    y|Y|yes|YES|Yes) return 0 ;;
    *) return 1 ;;
  esac
}

normalize_remote() {
  local value=$1

  case "$value" in
    https://github.com/*) printf '%s' "$value" ;;
    git@github.com:*) printf 'https://github.com/%s' "${value#git@github.com:}" ;;
    */*) printf 'https://github.com/%s.git' "${value%.git}" ;;
    *)
      printf '無法辨識 GitHub repository：%s\n' "$value" >&2
      return 1
      ;;
  esac
}

printf '\nLingua Local — GitHub upload\n'
printf '專案：%s\n\n' "$PROJECT_DIR"

if ! command -v git >/dev/null 2>&1; then
  printf '找不到 git，請先安裝 Xcode Command Line Tools：xcode-select --install\n' >&2
  exit 1
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git init
fi
git branch -M main

existing_remote="$(git remote get-url origin 2>/dev/null || true)"
remote_input="$(prompt_default 'GitHub repository URL 或 owner/repository' "${existing_remote:-$DEFAULT_REMOTE}")"
remote_url="$(normalize_remote "$remote_input")"
if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$remote_url"
else
  git remote add origin "$remote_url"
fi

printf 'GitHub Personal Access Token（輸入時不會顯示）: ' >&2
IFS= read -r -s GITHUB_ACCESS_TOKEN
printf '\n' >&2
if [[ -z "$GITHUB_ACCESS_TOKEN" ]]; then
  printf 'Access token 不可為空。\n' >&2
  exit 1
fi
export GITHUB_ACCESS_TOKEN
export UPLOAD_GITHUB_ASKPASS=1
export GIT_ASKPASS="$PROJECT_DIR/upload-to-github.sh"
export GIT_TERMINAL_PROMPT=0

repo_path="${remote_url#https://github.com/}"
github_owner="${repo_path%%/*}"
git_user_name="$(git config user.name || true)"
if [[ -z "$git_user_name" ]]; then
  git_user_name="$(prompt_default 'Git commit 顯示名稱' "$github_owner")"
  git config user.name "$git_user_name"
fi

git_user_email="$(git config user.email || true)"
if [[ -z "$git_user_email" ]]; then
  git_user_email="$(prompt_default 'Git commit Email' "${github_owner}@users.noreply.github.com")"
  git config user.email "$git_user_email"
fi

git add -A
git diff --cached --check

if ! git diff --cached --quiet; then
  commit_message="$(prompt_default 'Commit 訊息' 'Update Lingua Local project')"
  git commit -m "$commit_message"
elif ! git rev-parse --verify HEAD >/dev/null 2>&1; then
  printf '專案中沒有可提交的檔案。\n' >&2
  exit 1
else
  printf '沒有尚未提交的變更，沿用目前 commit。\n'
fi

printf '\n讀取 GitHub 上的既有內容…\n'
git -c credential.helper= fetch origin

if git show-ref --verify --quiet refs/remotes/origin/main; then
  if ! git merge-base --is-ancestor origin/main HEAD; then
    printf '\nGitHub 的 main 分支已有本機尚未包含的 commit。\n'
    printf '合併時會保留遠端獨有檔案；同名內容衝突則保留目前本機專案版本。\n'
    if ! confirm '要安全合併後繼續推送嗎？'; then
      printf '已取消，沒有覆蓋 GitHub 上的內容。\n'
      exit 1
    fi

    if git merge-base HEAD origin/main >/dev/null 2>&1; then
      git merge --no-edit -X ours origin/main
    else
      git merge --no-edit -X ours --allow-unrelated-histories origin/main
    fi
  fi
fi

printf '\n正在推送 main 分支…\n'
git -c credential.helper= push --set-upstream origin main

web_url="$remote_url"
web_url="${web_url%.git}"
if [[ "$web_url" == git@github.com:* ]]; then
  web_url="https://github.com/${web_url#git@github.com:}"
fi

trap - ERR
printf '\n✓ 上傳完成\n%s\n' "$web_url"
