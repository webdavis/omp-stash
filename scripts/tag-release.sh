#!/usr/bin/env bash

set -euo pipefail

readonly optional_scope='(\([^)]*\))?'
readonly breaking_change_pattern="^([a-z]+${optional_scope}!:|BREAKING[ -]CHANGE:)"
readonly feature_pattern="^feat${optional_scope}:"
readonly required_settings=(GH_TOKEN GITHUB_OUTPUT RELEASE_SIGNING_KEY RUNNER_TEMP)
readonly version_tags='v[0-9]*'

stop_when_a_setting_is_missing() {
  local setting
  for setting in "${required_settings[@]}"; do
    if [[ -z ${!setting:-} ]]; then
      echo "$setting is not set" >&2
      exit 2
    fi
  done
}

history_is_incomplete() {
  [[ "$(git rev-parse --is-shallow-repository)" == "true" ]]
}

stop_when_the_history_is_incomplete() {
  if history_is_incomplete; then
    echo "The checkout is shallow, so the commits since the last release are unknown. Fetch the full history." >&2
    exit 2
  fi
}

last_release_tag() {
  git describe --tags --match "$version_tags" --abbrev=0 2>/dev/null || true
}

commit_messages_since() {
  local last_tag="$1"
  git log --format=%B "${last_tag:+$last_tag..}HEAD"
}

have_a_breaking_change() {
  local commits="$1"
  grep -qE "$breaking_change_pattern" <<<"$commits"
}

have_a_feature() {
  local commits="$1"
  grep -qE "$feature_pattern" <<<"$commits"
}

version_bump_for() {
  local commits="$1"
  if have_a_breaking_change "$commits"; then
    echo major
  elif have_a_feature "$commits"; then
    echo minor
  else
    echo patch
  fi
}

write_the_next_version() {
  local bump="$1"
  npm version "$bump" --no-git-tag-version
}

write_the_release_key_to() {
  local key_file="$1"
  (umask 077 && printf '%s\n' "$RELEASE_SIGNING_KEY" >"$key_file")
}

use_ssh_signatures() {
  git config gpg.format ssh
}

use_the_signing_key_in() {
  local key_file="$1"
  git config user.signingkey "$key_file"
}

commit_the_version() {
  local tag="$1"
  git commit --gpg-sign --message "chore: release ${tag#v}" package.json
}

tag_the_version_commit() {
  local tag="$1"
  git tag --sign --message "$tag" "$tag"
}

let_git_use_the_github_token() {
  gh auth setup-git
}

push_the_commit_and_the_tag_atomically() {
  local tag="$1"
  git push --atomic origin HEAD:main "$tag"
}

report_the_tag_to_the_workflow() {
  local tag="$1"
  echo "tag=$tag" >>"$GITHUB_OUTPUT"
}

main() {
  local last_tag commits bump tag key_file
  stop_when_a_setting_is_missing
  stop_when_the_history_is_incomplete
  last_tag="$(last_release_tag)"
  commits="$(commit_messages_since "$last_tag")"
  bump="$(version_bump_for "$commits")"
  tag="$(write_the_next_version "$bump")"
  key_file="$RUNNER_TEMP/release-signing-key"
  write_the_release_key_to "$key_file"
  use_ssh_signatures
  use_the_signing_key_in "$key_file"
  commit_the_version "$tag"
  tag_the_version_commit "$tag"
  let_git_use_the_github_token
  push_the_commit_and_the_tag_atomically "$tag"
  report_the_tag_to_the_workflow "$tag"
}

main "$@"
