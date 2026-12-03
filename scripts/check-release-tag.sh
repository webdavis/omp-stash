#!/usr/bin/env bash

set -euo pipefail

if (($# != 1)); then
  echo "usage: $0 <tag>" >&2
  exit 2
fi

tag="$1"
version="v$(jq -r .version package.json)"

if [[ $version != "$tag" ]]; then
  echo "$tag does not match the version in package.json, $version" >&2
  exit 1
fi

if ! git merge-base --is-ancestor HEAD origin/main; then
  echo "$tag is not on main" >&2
  exit 1
fi
