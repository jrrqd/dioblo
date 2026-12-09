#!/usr/bin/env bash
# Run as the deploy account on RADR after pushing the desired Git revision.
set -euo pipefail
commit=$(git --git-dir=/home/ubuntu/dioblo-releases.git rev-parse --verify "${1:?pass a revision}^{commit}")
app=/opt/dioblo-online
revision="$app/releases/$commit"
scratch=$(mktemp -d)
trap 'rm -rf -- "$scratch"' EXIT
git --git-dir=/home/ubuntu/dioblo-releases.git archive "$commit" server src package.json deploy/radr | tar -xf - -C "$scratch"
node --check "$scratch/server/main.mjs"
sudo install -d -m 0755 "$app/releases" "$revision"
sudo cp -a "$scratch/server" "$scratch/src" "$scratch/package.json" "$revision/"
sudo chown -R root:root "$revision"
sudo chmod -R a+rX "$revision"
previous=$(readlink "$app/current" || true)
activate(){
    sudo ln -sfn "$1" "$app/current.next"
    sudo mv -Tf "$app/current.next" "$app/current"
}
sudo install -m 0644 "$scratch/deploy/radr/dioblo-online.service" /etc/systemd/system/dioblo-online.service
sudo install -m 0644 "$scratch/deploy/radr/dioblo-online.nginx" /etc/nginx/snippets/dioblo-online.conf
activate "$revision"
sudo systemctl daemon-reload
sudo systemctl enable dioblo-online.service
sudo systemctl restart dioblo-online.service
if ! curl --noproxy '*' --retry 10 --retry-connrefused --retry-delay 1 -fsS http://127.0.0.1:3074/api/multi/presence; then
    if [[ -n "$previous" && "$previous" != "$revision" ]]; then
        activate "$previous"
        sudo systemctl restart dioblo-online.service
    fi
    exit 1
fi
portal=/etc/nginx/snippets/gameradr.conf
include='include /etc/nginx/snippets/dioblo-online.conf;'
if ! sudo grep -Fxq "$include" "$portal"; then
    sudo cp -p "$portal" "$scratch/gameradr.before"
    printf '\n%s\n' "$include" | sudo tee -a "$portal" >/dev/null
    if ! sudo nginx -t; then
        sudo cp -p "$scratch/gameradr.before" "$portal"
        exit 1
    fi
else
    sudo nginx -t
fi
sudo systemctl reload nginx
sudo systemctl is-active dioblo-online.service
