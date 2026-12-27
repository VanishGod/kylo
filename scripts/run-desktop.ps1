param(
    [string]$StageDir = ''
)

$ErrorActionPreference = 'Stop'

if (-not $StageDir) {
    $StageDir = Join-Path $env:LOCALAPPDATA 'Programs\Kylo'
}

$exe = Join-Path $StageDir 'Kylo.exe'
if (-not (Test-Path $exe)) {
    throw "Kylo no está instalado en $StageDir. Ejecuta pnpm desktop:build primero."
}

Start-Process -FilePath $exe
