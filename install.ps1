<#
.SYNOPSIS
  Installs (or updates, or removes) the master-prompt plugin for Claude Code, for your user.

.EXAMPLE
  .\install.ps1                              # install with defaults (sonnet, chat reading off)
  .\install.ps1 -Model opus                  # change the model
  .\install.ps1 -ChatContext recent          # let it read the last 10 messages
  .\install.ps1 -Effort low                  # think less (faster, cheaper); default = the model's own
  .\install.ps1 -Uninstall                   # remove it

  Safe to run again: an existing install keeps its settings unless you pass -Model, -ChatContext or -Effort.
#>
param(
  [string]$Model,
  [string]$ChatContext,
  [string]$Effort,
  [switch]$Uninstall
)

$ErrorActionPreference = 'Stop'
$Plugin = 'master-prompt@master-prompt'
$Repo = $PSScriptRoot

function Fail($msg) { Write-Host "master-prompt: $msg" -ForegroundColor Red; exit 1 }

function Find-Claude {
  if ($env:CLAUDE_EXE) {
    if (Test-Path $env:CLAUDE_EXE) { return $env:CLAUDE_EXE }
    Fail "CLAUDE_EXE is set to '$env:CLAUDE_EXE', but no file is there."
  }
  $onPath = Get-Command claude -ErrorAction SilentlyContinue
  if ($onPath) { return $onPath.Source }
  # The Claude desktop app bundles the CLI here; take the newest copy.
  $bundled = Get-ChildItem "$env:LOCALAPPDATA\Claude-Data\*\claude-code\*\*\claude.exe" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($bundled) { return $bundled.FullName }
  Fail "Claude Code's 'claude' command wasn't found. Install Claude Code (https://claude.com/claude-code), or set CLAUDE_EXE to the full path of claude.exe."
}

if ($Model -and $Model -notmatch '^[A-Za-z0-9][A-Za-z0-9._:\-\[\]/]*$') {
  Fail "-Model '$Model' isn't a model name. Use sonnet, opus, haiku or a full model id such as claude-sonnet-5-5."
}
if ($ChatContext -and @('off', 'recent', 'whole') -notcontains $ChatContext.ToLower()) {
  Fail "-ChatContext '$ChatContext' must be off, recent or whole."
}
if ($Effort -and @('default', 'low', 'medium', 'high', 'xhigh', 'max') -notcontains $Effort.ToLower()) {
  Fail "-Effort '$Effort' must be default, low, medium, high, xhigh or max."
}

$claude = Find-Claude
# Native stderr would stop the script under ErrorActionPreference=Stop in Windows PowerShell; these calls may write to it.
function Invoke-Quiet { $ErrorActionPreference = 'Continue'; & $claude @args 2>&1 | Out-String }
$isInstalled = (Invoke-Quiet plugin list) -match [regex]::Escape($Plugin)

if ($Uninstall) {
  if ($isInstalled) { & $claude plugin uninstall $Plugin; if ($LASTEXITCODE) { Fail 'uninstall failed (see above).' } }
  Invoke-Quiet plugin marketplace remove master-prompt | Out-Null
  Write-Host 'master-prompt removed. Start a new Claude Code session to see it gone.'
  exit 0
}

$config = @()
# A fresh install writes both settings so they show in /plugin; a re-run only changes what you pass.
if (-not $isInstalled -and -not $Model) { $Model = 'sonnet' }
if (-not $isInstalled -and -not $ChatContext) { $ChatContext = 'off' }
if (-not $isInstalled -and -not $Effort) { $Effort = 'default' }
if ($Model) { $config += @('--config', "model=$Model") }
if ($ChatContext) { $config += @('--config', "chatContext=$($ChatContext.ToLower())") }
if ($Effort) { $config += @('--config', "effort=$($Effort.ToLower())") }

& $claude plugin install master-prompt --marketplace $Repo @config
if ($LASTEXITCODE) { Fail 'install failed (see above).' }

Write-Host ''
Write-Host 'master-prompt is installed. Start a new Claude Code session (desktop Code tab or terminal);'
Write-Host 'the Master prompt pill appears above the right end of the message box.'
Write-Host "Plugin files are read from $Repo, so keep this folder where it is."
