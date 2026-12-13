#!/usr/bin/env bash
set -euo pipefail

revision=${SSH_ORIGINAL_COMMAND:-}
if [[ ! $revision =~ ^[0-9a-f]{40}$ ]]; then
    echo "Expected a full Git commit SHA" >&2
    exit 1
fi

container=marketplace-frontend
project_dir=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' "$container")
project_name=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$container")
config_files=$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.config_files"}}' "$container")
if [[ -z $project_dir || -z $project_name || -z $config_files ]]; then
    echo "Could not read the deployed Compose project from $container" >&2
    exit 1
fi

cd "$project_dir"
if [[ $(git branch --show-current) != master ]]; then
    echo "Expected the VPS checkout to be on master" >&2
    exit 1
fi

GIT_TERMINAL_PROMPT=0 git fetch --no-tags origin refs/heads/master
if [[ $(git rev-parse FETCH_HEAD) != "$revision" ]]; then
    echo "The tested commit is no longer the tip of origin/master. Skipping deployment."
    exit 0
fi
git merge --ff-only "$revision"
if [[ $(git rev-parse HEAD) != "$revision" ]]; then
    echo "The VPS checkout does not match the tested commit" >&2
    exit 1
fi

IFS=, read -ra files <<< "$config_files"
compose=(docker compose --project-name "$project_name")
for file in "${files[@]}"; do
    compose+=(-f "$file")
done

"${compose[@]}" up -d --build --no-deps app frontend
binding=$("${compose[@]}" port frontend 80)
curl --silent --show-error --fail --retry 12 --retry-delay 3 --retry-connrefused \
    --max-time 5 --output /dev/null "http://127.0.0.1:${binding##*:}/api/products"
"${compose[@]}" ps app frontend
