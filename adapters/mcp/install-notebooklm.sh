#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: install-notebooklm.sh [--repo-root PATH] [--codex-home PATH] [--uvx-bin PATH]

Registers the NotebookLM MCP launcher in Codex config:
  $HOME/.codex/config.toml

Options:
  --repo-root PATH    Override repository root.
  --codex-home PATH   Override Codex home. Default: $CODEX_HOME or $HOME/.codex
  --uvx-bin PATH      Override uvx binary path. Default: auto-detect from PATH.
  -h, --help          Show this help.
EOF
}

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
codex_home="${CODEX_HOME:-${HOME}/.codex}"
uvx_bin=""
server_name="notebooklm"
config_helper="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/lib/config-toml.cjs"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo-root)
      repo_root="$2"
      shift 2
      ;;
    --codex-home)
      codex_home="$2"
      shift 2
      ;;
    --uvx-bin)
      uvx_bin="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      usage >&2
      exit 1
      ;;
  esac
done

mcp_root="${repo_root}/mcp/notebooklm"
template_path="${mcp_root}/codex-config.toml.template"
config_path="${codex_home}/config.toml"

if [[ ! -f "${mcp_root}/package.json" ]]; then
  echo "Missing package.json: ${mcp_root}/package.json" >&2
  exit 1
fi

if [[ ! -f "${template_path}" ]]; then
  echo "Missing template: ${template_path}" >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Missing node in PATH. Install Node.js >=20 before using this MCP." >&2
  exit 1
fi

if [[ -z "${uvx_bin}" ]]; then
  uvx_bin="$(command -v uvx || true)"
fi

if [[ -z "${uvx_bin}" ]]; then
  echo "Missing uvx in PATH. Install uv first, then rerun this installer." >&2
  exit 1
fi

if [[ ! -x "${uvx_bin}" ]]; then
  echo "uvx binary is not executable: ${uvx_bin}" >&2
  exit 1
fi

CF_MCP_INSTALL_CONFIG_PATH="${config_path}" \
CF_MCP_INSTALL_TEMPLATE_PATH="${template_path}" \
CF_MCP_INSTALL_SERVER_NAME="${server_name}" \
CF_MCP_INSTALL_ENTRY_POINT="${mcp_root}/src/index.js" \
CF_MCP_INSTALL_MCP_ROOT="${mcp_root}" \
CF_MCP_INSTALL_UVX_BIN="${uvx_bin}" \
node "${config_helper}"

echo "Updated Codex MCP config in: ${config_path}"
echo "Registered MCP server '${server_name}' with uvx binary: ${uvx_bin}"
printf 'Next step: prepare the reviewed package explicitly: node %q\n' "${mcp_root}/src/provision.js"
echo "Use NOTEBOOKLM_MCP_UVX_BIN=${uvx_bin} for preparation too. The preparation output includes the pinned login command."
