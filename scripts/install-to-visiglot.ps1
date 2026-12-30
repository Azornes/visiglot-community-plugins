param(
    [string]$VisiglotDir = (Join-Path $PSScriptRoot "..\..\Visiglot"),
    [switch]$Release,
    [switch]$IncludeExtensions
)

$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$visiglotRoot = Resolve-Path $VisiglotDir
$pluginsDst = Join-Path $visiglotRoot "plugins"
$manifestPath = Join-Path $repoRoot "Cargo.toml"
$profileDir = if ($Release) { "release" } else { "debug" }

$buildArgs = @("build", "-p", "google_free_translator", "--manifest-path", $manifestPath)
if ($Release) {
    $buildArgs += "--release"
}

Write-Host "Building google_free_translator -> cargo $($buildArgs -join ' ')"
& cargo @buildArgs
if ($LASTEXITCODE -ne 0) {
    throw "cargo build failed with exit code $LASTEXITCODE"
}

$dll = Join-Path $repoRoot "target\$profileDir\google_free_translator.dll"
if (-not (Test-Path $dll)) {
    throw "Expected built plugin not found: $dll"
}

New-Item -ItemType Directory -Force -Path $pluginsDst | Out-Null
Copy-Item -Force $dll (Join-Path $pluginsDst "google_free_translator.dll")
$sizeKb = [Math]::Round((Get-Item $dll).Length / 1KB, 1)
Write-Host "Installed google_free_translator.dll ($sizeKb KB) -> $pluginsDst"

if ($IncludeExtensions) {
    $localAppData = if ($env:LOCALAPPDATA) { $env:LOCALAPPDATA } else { [System.IO.Path]::GetTempPath() }
    foreach ($cat in @("ocr", "translators")) {
        $srcDir = Join-Path $repoRoot "extensions\$cat"
        $dstDir = Join-Path $localAppData "visiglot\extensions\$cat"
        New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
        Copy-Item -Recurse -Force "$srcDir\*" $dstDir
        Write-Host "Installed community $cat extensions -> $dstDir"
    }
}
