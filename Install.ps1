# Windows PowerShell 5.1 and PowerShell 7. Run in a new process for -Activate.
[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$AppHome = $env:HERDR_APP_HOME,
    [switch]$Activate
)
$ErrorActionPreference = 'Stop'
if (-not $AppHome) { $AppHome = Join-Path $HOME '.config\herdr-app' }
if (-not (Test-Path -LiteralPath $AppHome -PathType Container)) {
    throw "Open Herdr App once or specify -AppHome. Missing: $AppHome"
}
$AppHome = (Resolve-Path -LiteralPath $AppHome).Path
$exe = (Get-Command herdr-app -CommandType Application -ErrorAction Stop).Source
$items = @('mods\pass-zh', 'themes\pass-zh.json', 'layouts\pass-zh.svg', 'layouts\pass-zh.json')
foreach ($item in $items) {
    $source = Join-Path $PSScriptRoot $item
    $target = Join-Path $AppHome $item
    if (-not (Test-Path -LiteralPath $source)) { throw "Missing source: $source" }
    if (-not (Test-Path -LiteralPath (Split-Path -Parent $target) -PathType Container)) {
        throw "Incomplete Herdr folders. Open Herdr App or check -AppHome: $AppHome"
    }
    if (Test-Path -LiteralPath $target) { throw "Already exists, refusing to overwrite: $target" }
}

if (-not $PSCmdlet.ShouldProcess($AppHome, 'Install pass-zh layout')) { return }
$previousHome = $env:HERDR_APP_HOME
try {
    $env:HERDR_APP_HOME = $AppHome
    if ($Activate) {
        $before = & $exe status | Out-String
        if ($LASTEXITCODE -ne 0) { throw 'Open the target Herdr App before using -Activate.' }
        Write-Output ('Previous layout: ' + ($before | ConvertFrom-Json).layout)
    }
    # Load the layout last, after the mod and its resources are available.
    foreach ($item in $items) {
        $target = Join-Path $AppHome $item
        Copy-Item -LiteralPath (Join-Path $PSScriptRoot $item) -Destination $target -Recurse -ErrorAction Stop
        if ($item -eq 'mods\pass-zh') {
            & $exe check $target | Out-Host
            if ($LASTEXITCODE -ne 0) { throw "Mod check failed. Inspect the new folder: $target" }
        }
    }
    if ($Activate) {
        Start-Sleep -Milliseconds 950
        & $exe do layout.switch --name pass-zh | Out-Host
        if ($LASTEXITCODE -ne 0) { throw 'Installed, but could not switch. Check herdr-app status.' }
        Start-Sleep -Milliseconds 500
        $result = & $exe status | Out-String
        if ($LASTEXITCODE -ne 0) { throw 'Could not verify the Herdr window.' }
        $status = $result | ConvertFrom-Json
        if ($status.layout -ne 'pass-zh' -or $status.errors.Count -gt 0) {
            throw 'Check herdr-app status for layout and mod errors.'
        }
        Write-Output 'The Pass ZH is active.'
    } else {
        Write-Output 'Installed. To switch in the target window: herdr-app do layout.switch --name pass-zh'
    }
} finally {
    $env:HERDR_APP_HOME = $previousHome
}
