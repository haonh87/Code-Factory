param(
  [string]$RepoRoot = (Split-Path -Parent (Split-Path -Parent (Split-Path -Parent $PSCommandPath))),
  [string]$CodexHome = (Join-Path $HOME ".codex"),
  [string]$AllowedRoot,
  [string]$GitLabHost = "gitlab.ggg.com.vn"
)

$ErrorActionPreference = "Stop"

$resolvedRepoRoot = [IO.Path]::GetFullPath($RepoRoot)
$mcpRoot = Join-Path $resolvedRepoRoot "mcp\gitlab"
$packageJson = Join-Path $mcpRoot "package.json"
$templatePath = Join-Path $mcpRoot "codex-config.toml.template"
$configPath = Join-Path $CodexHome "config.toml"
$mcpServerName = "gitlab"

if (-not ([IO.File]::Exists($packageJson))) {
  throw "Missing package.json: $packageJson"
}

if (-not ([IO.File]::Exists($templatePath))) {
  throw "Missing template: $templatePath"
}

if (-not $AllowedRoot) {
  $AllowedRoot = Split-Path -Parent $resolvedRepoRoot
}

$resolvedAllowedRoot = [IO.Path]::GetFullPath($AllowedRoot)
$normalizedMcpRoot = $mcpRoot
$normalizedEntryPoint = (Join-Path $mcpRoot "src\index.js")
$normalizedAllowedRoot = $resolvedAllowedRoot
if (-not [IO.Directory]::Exists($resolvedAllowedRoot)) { throw "Allowed root directory does not exist." }

Push-Location -LiteralPath $mcpRoot
try {
  npm install
  if ($LASTEXITCODE -ne 0) { throw "npm install failed." }
}
finally {
  Pop-Location
}

# Process environment avoids native argument re-quoting and legacy stdin encoding.
$installerValues = @{
  CF_MCP_INSTALL_CONFIG_PATH = $configPath
  CF_MCP_INSTALL_TEMPLATE_PATH = $templatePath
  CF_MCP_INSTALL_SERVER_NAME = $mcpServerName
  CF_MCP_INSTALL_ENTRY_POINT = $normalizedEntryPoint
  CF_MCP_INSTALL_MCP_ROOT = $normalizedMcpRoot
  CF_MCP_INSTALL_ALLOWED_ROOT = $normalizedAllowedRoot
  CF_MCP_INSTALL_GITLAB_HOST = $GitLabHost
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


Write-Host "Installed GitLab MCP dependencies in: $mcpRoot"
Write-Host "Updated Codex MCP config in: $configPath"
Write-Host "Registered MCP server '$mcpServerName' with allowed root: $resolvedAllowedRoot and host: $GitLabHost"
