#!/usr/bin/env bash
# Instala bajo demanda las herramientas de vídeo que no van en este repositorio público: pesan mucho o traen
# música e imágenes de terceros que no conviene redistribuir. Cada una queda fijada al commit revisado.
#
# Uso: bash scripts/instalar_bajo_demanda.sh shotcraft|stickman|herk
#   shotcraft  Video Shotcraft (Apache 2.0, ~60 MB)         -> ~/.claude/skills/video-shotcraft
#   stickman   Stickman Video Director (MIT, ~720 MB)       -> ~/.claude/skills/directing-stickman-videos
#   herk       Herk Edit Kit (MIT, ~410 MB, con npm ci)     -> ~/herk-edit-kit (carpeta de trabajo)
set -euo pipefail

SKILLS="${HOME}/.claude/skills"

# traer <dueño/repo> <commit> <carpeta>: descarga solo ese commit en una carpeta nueva.
traer() {
  local repo=$1 commit=$2 dir=$3
  mkdir -p "$dir"
  git -C "$dir" init -q
  git -C "$dir" fetch -q --depth 1 "https://github.com/${repo}.git" "$commit"
  git -C "$dir" checkout -q FETCH_HEAD
}

ya_esta() {
  if [ -e "$1" ]; then
    echo "Ya está instalado en $1"
    exit 0
  fi
}

case "${1:-}" in
  shotcraft)
    dir="${SKILLS}/video-shotcraft"
    ya_esta "$dir"
    traer Vincentwei1021/video-shotcraft 16e66b021d9d33096c06a45afcfe5615e581dc72 "$dir"
    ;;
  stickman)
    # Solo la carpeta de la skill: el resto del repositorio son vídeos de muestra.
    dir="${SKILLS}/directing-stickman-videos"
    ya_esta "$dir"
    tmp=$(mktemp -d)
    trap 'rm -rf "$tmp"' EXIT
    git clone -q --depth 1 --filter=blob:none --sparse --no-checkout \
      https://github.com/doorlessai/stickman-video-director.git "$tmp/repo"
    git -C "$tmp/repo" sparse-checkout set skills/directing-stickman-videos
    git -C "$tmp/repo" fetch -q --depth 1 origin 4c7e8c091991fc2d403b3a748ba16e6aca305898
    git -C "$tmp/repo" checkout -q FETCH_HEAD
    mkdir -p "$SKILLS"
    cp -r "$tmp/repo/skills/directing-stickman-videos" "$dir"
    ;;
  herk)
    dir="${HOME}/herk-edit-kit"
    ya_esta "$dir"
    traer nateherkai/herk-edit-kit 10511e5af86fc47756ea89803b397422e2d89284 "$dir"
    (cd "$dir" && npm ci --no-audit --no-fund)
    ;;
  *)
    sed -n '2,8p' "$0"
    exit 1
    ;;
esac
echo "Instalado en $dir"
