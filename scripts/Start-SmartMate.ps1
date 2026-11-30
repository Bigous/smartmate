param([string]$Config = 'config.local.json')

$repoRoot = Split-Path -Parent $PSScriptRoot
$previousConfig = $env:SMART_MATE_CONFIG
Push-Location -LiteralPath $repoRoot
try {
    if (-not (Test-Path -LiteralPath $Config)) {
        throw 'Personal configuration is missing. Follow docs/prototype.md before starting.'
    }
    $env:SMART_MATE_CONFIG = (Resolve-Path -LiteralPath $Config).Path
    & node (Join-Path $PSScriptRoot 'lab.mjs') open
    if ($LASTEXITCODE -ne 0) { throw 'SmartMate could not open the configured laboratory.' }
} finally {
    $env:SMART_MATE_CONFIG = $previousConfig
    Pop-Location
}
