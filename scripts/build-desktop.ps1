param(
    [switch]$SkipBuild,
    [switch]$Installer,
    [string]$RuntimeSource = '',
    [string]$StageDir = ''
)

$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$Name = 'Kylo'
$Version = '1.0.0'
$ReleaseDir = Join-Path $Root 'release'

if (-not $StageDir) {
    $StageDir = Join-Path $env:LOCALAPPDATA 'Programs\Kylo'
}
$StageDir = [System.IO.Path]::GetFullPath($StageDir)
$StageParent = Split-Path -Parent $StageDir
$StageName = Split-Path -Leaf $StageDir
$AppResources = Join-Path $StageDir 'resources\app'

function Write-Step([string]$Message) {
    Write-Host ""
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Find-RuntimeSource {
    $candidates = @()
    if ($RuntimeSource) { $candidates += $RuntimeSource }
    if ($env:KYLO_ELECTRON_RUNTIME) { $candidates += $env:KYLO_ELECTRON_RUNTIME }
    $candidates += (Join-Path $env:LOCALAPPDATA 'Programs\@opencode-aidesktop')

    foreach ($candidate in $candidates) {
        if (-not (Test-Path $candidate)) { continue }
        $electron = Join-Path $candidate 'electron.exe'
        $openCode = Join-Path $candidate 'OpenCode.exe'
        if (Test-Path $electron) { return [pscustomobject]@{ Path = $candidate; Exe = $electron } }
        if (Test-Path $openCode) { return [pscustomobject]@{ Path = $candidate; Exe = $openCode } }
    }

    throw "No se encontró un runtime de Electron. Instala Electron o define KYLO_ELECTRON_RUNTIME con la carpeta que contiene electron.exe."
}

if (Get-Process -Name $Name -ErrorAction SilentlyContinue) {
    throw "Kylo está abierto. Ciérralo antes de volver a compilar."
}

$runtime = Find-RuntimeSource
Write-Step "Runtime de Electron: $($runtime.Path)"

Push-Location $Root
try {
    if (-not $SkipBuild) {
        Write-Step "Compilando la interfaz web"
        & pnpm build
        if ($LASTEXITCODE -ne 0) { throw "pnpm build falló con código $LASTEXITCODE." }
    }
} finally {
    Pop-Location
}

$distDir = Join-Path $Root 'dist'
$indexFile = Join-Path $distDir 'index.html'
if (-not (Test-Path $indexFile)) {
    throw "No existe dist/index.html. Ejecuta pnpm build antes de empaquetar."
}

$iconPng = Join-Path $Root 'build\icon.png'
$iconIco = Join-Path $Root 'build\icon.ico'
if (-not (Test-Path $iconPng)) {
    Write-Step "Generando el icono PNG"
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Root 'scripts\make-icon.ps1')
    if ($LASTEXITCODE -ne 0) { throw "No se pudo generar build/icon.png." }
}
if (-not (Test-Path $iconIco)) {
    Write-Step "Generando el icono ICO"
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Root 'scripts\make-ico.ps1')
    if ($LASTEXITCODE -ne 0) { throw "No se pudo generar build/icon.ico." }
}

Write-Step "Preparando la aplicación en $StageDir"
if (Test-Path $StageDir) { Remove-Item $StageDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $StageDir, $AppResources | Out-Null

$excludedFiles = @('electron.exe', 'OpenCode.exe', 'Uninstall OpenCode.exe')
Get-ChildItem $runtime.Path -File | Where-Object { $_.Name -notin $excludedFiles } | ForEach-Object {
    Copy-Item $_.FullName -Destination (Join-Path $StageDir $_.Name)
}

$localesSource = Join-Path $runtime.Path 'locales'
if (Test-Path $localesSource) {
    $localesTarget = Join-Path $StageDir 'locales'
    New-Item -ItemType Directory -Force -Path $localesTarget | Out-Null
    Copy-Item (Join-Path $localesSource '*') -Destination $localesTarget -Recurse -Force
}

$exePath = Join-Path $StageDir 'Kylo.exe'
Copy-Item $runtime.Exe -Destination $exePath

$rceditSource = Join-Path $Root 'build\tools\rcedit\package\bin\rcedit-x64.exe'
if (Test-Path $rceditSource) {
    Write-Step "Aplicando icono y datos de versión al ejecutable"
    # rcedit necesita ejecutarse fuera del workspace restringido para poder
    # confirmar los cambios del ejecutable.
    $toolsDir = Join-Path $env:TEMP 'opencode\kylo-tools'
    New-Item -ItemType Directory -Force -Path $toolsDir | Out-Null
    $rcedit = Join-Path $toolsDir 'rcedit-x64.exe'
    Copy-Item $rceditSource -Destination $rcedit -Force
    & $rcedit $exePath `
        --set-icon $iconIco `
        --set-file-version "$Version.0" `
        --set-product-version "$Version.0" `
        --set-version-string FileDescription $Name `
        --set-version-string ProductName $Name `
        --set-version-string CompanyName $Name `
        --set-version-string LegalCopyright "Copyright (c) 2026 Kylo" `
        --set-version-string InternalName $Name `
        --set-version-string OriginalFilename "$Name.exe"
    if ($LASTEXITCODE -ne 0) { throw "rcedit falló con código $LASTEXITCODE." }
} else {
    Write-Warning "No se encontró rcedit; el ejecutable conservará el icono y los metadatos del runtime original."
}

Write-Step "Copiando la aplicación"
$distTarget = Join-Path $AppResources 'dist'
New-Item -ItemType Directory -Force -Path $distTarget | Out-Null
Copy-Item (Join-Path $distDir '*') -Destination $distTarget -Recurse -Force
Copy-Item (Join-Path $Root 'electron\main.mjs') -Destination (Join-Path $AppResources 'main.mjs') -Force
$appBuildDir = Join-Path $AppResources 'build'
New-Item -ItemType Directory -Force -Path $appBuildDir | Out-Null
Copy-Item $iconPng -Destination (Join-Path $appBuildDir 'icon.png') -Force
Copy-Item $iconIco -Destination (Join-Path $appBuildDir 'icon.ico') -Force

$appPackage = [ordered]@{
    name = 'kylo'
    productName = $Name
    version = $Version
    description = 'Kylo - El hogar de tus mascotas'
    main = 'main.mjs'
    type = 'module'
    private = $true
}
$appPackageJson = $appPackage | ConvertTo-Json
[System.IO.File]::WriteAllText(
    (Join-Path $AppResources 'package.json'),
    $appPackageJson,
    (New-Object System.Text.UTF8Encoding($false))
)

$readme = @"
Kylo $Version
============

Tus mascotas, tu hogar cozy.

Para abrir la aplicación, ejecuta Kylo.exe.

Los datos se guardan en:
  %APPDATA%\Kylo

Esta carpeta se puede mover a otra ubicación. Si quieres una copia
portable, conserva todos los archivos juntos.

Hecho con Electron y mucho cariño.
"@
[System.IO.File]::WriteAllText(
    (Join-Path $StageDir 'LEEME.txt'),
    $readme.Replace("`r`n", "`n"),
    (New-Object System.Text.UTF8Encoding($false))
)

$appBytes = (Get-ChildItem $StageDir -Recurse -File | Measure-Object -Property Length -Sum).Sum
New-Item -ItemType Directory -Force -Path $ReleaseDir | Out-Null

Write-Step "Creando el ZIP portable"
$zipPath = Join-Path $ReleaseDir "Kylo-$Version-win32-x64.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
& tar.exe -a -c -f $zipPath -C $StageParent $StageName
if ($LASTEXITCODE -ne 0) { throw "No se pudo crear el ZIP (código $LASTEXITCODE)." }

$zipBytes = (Get-Item $zipPath).Length
Write-Host ""
Write-Host "Listo." -ForegroundColor Green
Write-Host ("  Instalación: {0} ({1:N1} MB)" -f $StageDir, ($appBytes / 1MB))
Write-Host ("  ZIP:         {0} ({1:N1} MB)" -f $zipPath, ($zipBytes / 1MB))
Write-Host ("  Ejecutable:  {0}" -f $exePath)

if ($Installer) {
    Write-Step "Creando el instalador"
    & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Root 'scripts\build-installer.ps1') -ZipPath $zipPath -Version $Version -IconPath $iconIco
    if ($LASTEXITCODE -ne 0) { throw "No se pudo crear el instalador." }
}
