#!/usr/bin/env bash
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: install-session-search.sh [--repo-root PATH] [--codex-home PATH] [--allowed-root PATH]

Installs dependencies for the Session Search MCP and registers it in Codex config:
  $HOME/.codex/config.toml

Options:
  --repo-root PATH    Override repository root.
  --codex-home PATH   Override Codex home. Default: $CODEX_HOME or $HOME/.codex
  --allowed-root PATH Override SESSION_SEARCH_ALLOWED_ROOT. Default: repo root.
  -h, --help          Show this help.
EOF
}

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
codex_home="${CODEX_HOME:-${HOME}/.codex}"
allowed_root=""
server_name="session-search"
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
    --allowed-root)
      allowed_root="$2"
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

mcp_root="${repo_root}/mcp/session-search"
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

if ! command -v cass >/dev/null 2>&1; then
  echo "Missing cass in PATH. Install cass or set SESSION_SEARCH_CASS_BIN before using this MCP." >&2
  exit 1
fi

if [[ -z "${allowed_root}" ]]; then
  allowed_root="${repo_root}"
fi

cd "${mcp_root}"
npm install

CF_MCP_INSTALL_CONFIG_PATH="${config_path}" \
CF_MCP_INSTALL_TEMPLATE_PATH="${template_path}" \
CF_MCP_INSTALL_SERVER_NAME="${server_name}" \
CF_MCP_INSTALL_ENTRY_POINT="${mcp_root}/src/index.js" \
CF_MCP_INSTALL_MCP_ROOT="${mcp_root}" \
CF_MCP_INSTALL_ALLOWED_ROOT="${allowed_root}" \
CF_MCP_INSTALL_SESSIONS_ROOT="${SESSION_SEARCH_SESSIONS_ROOT:-${codex_home}/sessions}" \
node "${config_helper}"

echo "Installed Session Search MCP dependencies in: ${mcp_root}"
echo "Updated Codex MCP config in: ${config_path}"
echo "Registered MCP server '${server_name}' with allowed root: ${allowed_root}"
