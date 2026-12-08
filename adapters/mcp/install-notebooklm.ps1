param(
  [string]$RepoRoot = (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSCommandPath))),
  [string]$CodexHome = (Join-Path $HOME ".codex"),
  [string]$UvxBin
)

$ErrorActionPreference = "Stop"

$resolvedRepoRoot = [IO.Path]::GetFullPath($RepoRoot)
$mcpRoot = Join-Path $resolvedRepoRoot "mcp\notebooklm"
$packageJson = Join-Path $mcpRoot "package.json"
$templatePath = Join-Path $mcpRoot "codex-config.toml.template"
$configPath = Join-Path $CodexHome "config.toml"
$mcpServerName = "notebooklm"

if (-not ([IO.File]::Exists($packageJson))) {
  throw "Missing package.json: $packageJson"
}

if (-not ([IO.File]::Exists($templatePath))) {
  throw "Missing template: $templatePath"
}

$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCommand) {
  throw "Missing node in PATH. Install Node.js >=20 before using this MCP."
}

if (-not $UvxBin) {
  $uvxCommand = Get-Command uvx -ErrorAction SilentlyContinue
  if (-not $uvxCommand) {
    throw "Missing uvx in PATH. Install uv first, then rerun this installer."
  }
  $UvxBin = $uvxCommand.Source
}

if (-not ([IO.File]::Exists($UvxBin))) {
  throw "uvx binary not found: $UvxBin"
}

$normalizedMcpRoot = $mcpRoot
$normalizedEntryPoint = (Join-Path $mcpRoot "src\index.js")
$normalizedUvxBin = [IO.Path]::GetFullPath($UvxBin)

# Process environment avoids native argument re-quoting and legacy stdin encoding.
$installerValues = @{
  CF_MCP_INSTALL_CONFIG_PATH = $configPath
  CF_MCP_INSTALL_TEMPLATE_PATH = $templatePath
  CF_MCP_INSTALL_SERVER_NAME = $mcpServerName
  CF_MCP_INSTALL_ENTRY_POINT = $normalizedEntryPoint
  CF_MCP_INSTALL_MCP_ROOT = $normalizedMcpRoot
  CF_MCP_INSTALL_UVX_BIN = $normalizedUvxBin
}
$previousValues = @{}
try {
  foreach ($key in $installerValues.Keys) {
    $previousValues[$key] = [Environment]::GetEnvironmentVariable($key, "Process")
    [Environment]::SetEnvironmentVariable($key, $installerValues[$key], "Process")
  }
  $configHelper = Join-Path $PSScriptRoot "lib/config-toml.cjs"
  & node $configHelper
  if ($LASTEXITCODE -ne 0) { throw "MCP config update failed; original configuration retained." }
}
finally {
  foreach ($key in $previousValues.Keys) {
    [Environment]::SetEnvironmentVariable($key, $previousValues[$key], "Process")
  }
}


Write-Host "Updated Codex MCP config in: $configPath"
Write-Host "Registered MCP server '$mcpServerName' with uvx binary: $normalizedUvxBin"
$provisionPath = (Join-Path $mcpRoot "src/provision.js").Replace("'", "''")
Write-Host "Next step: prepare the reviewed package explicitly: node '$provisionPath'"
Write-Host "Use NOTEBOOKLM_MCP_UVX_BIN=$normalizedUvxBin for preparation too. The preparation output includes the pinned login command."
