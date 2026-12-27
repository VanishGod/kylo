param(
    [Parameter(Mandatory = $true)]
    [string]$ZipPath,
    [Parameter(Mandatory = $true)]
    [string]$Version,
    [string]$IconPath = ''
)

$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$ReleaseDir = Join-Path $Root 'release'
$SetupPath = Join-Path $ReleaseDir "Kylo-$Version-Setup.exe"
$PayloadDir = Join-Path $env:TEMP 'opencode\kylo-installer-payload'
$SedPath = Join-Path $PayloadDir 'kylo.sed'
$ZipName = Split-Path $ZipPath -Leaf

if (-not (Test-Path $ZipPath)) {
    throw "No existe el ZIP: $ZipPath"
}

if (Test-Path $PayloadDir) { Remove-Item $PayloadDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $PayloadDir, $ReleaseDir | Out-Null
Copy-Item $ZipPath -Destination (Join-Path $PayloadDir $ZipName) -Force

$installCmd = @"
@echo off
setlocal
set "TARGET=%LOCALAPPDATA%\Programs\Kylo"
set "ZIP=%~dp0$ZipName"

echo.
echo  Instalando Kylo $Version...
echo.

taskkill /IM Kylo.exe /F >nul 2>&1
timeout /t 1 /nobreak >nul

if exist "%TARGET%" rmdir /s /q "%TARGET%"
if exist "%TARGET%" goto :busy
if not exist "%LOCALAPPDATA%\Programs" mkdir "%LOCALAPPDATA%\Programs"

tar -xf "%ZIP%" -C "%LOCALAPPDATA%\Programs"
if errorlevel 1 (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -LiteralPath '%ZIP%' -DestinationPath '%LOCALAPPDATA%\Programs' -Force"
    if errorlevel 1 goto :error
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1" -Target "%TARGET%" -Version "$Version"
if errorlevel 1 goto :error

echo.
echo  Kylo se ha instalado correctamente.
start "" "%TARGET%\Kylo.exe"
exit /b 0

:busy
echo.
echo  No se pudo cerrar la version anterior de Kylo.
echo  Cierra Kylo y vuelve a ejecutar el instalador.
pause
exit /b 1

:error
echo.
echo  No se pudo instalar Kylo.
pause
exit /b 1
"@

$installPs1 = @'
param(
    [Parameter(Mandatory = $true)]
    [string]$Target,
    [string]$Version = '1.0.0'
)

$ErrorActionPreference = 'Stop'
$exe = Join-Path $Target 'Kylo.exe'
if (-not (Test-Path $exe)) {
    throw "No se encontro Kylo.exe en $Target"
}

$shell = New-Object -ComObject WScript.Shell
$desktop = [Environment]::GetFolderPath('Desktop')
$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'
$shortcuts = @(
    (Join-Path $desktop 'Kylo.lnk'),
    (Join-Path $startMenu 'Kylo.lnk')
)

foreach ($path in $shortcuts) {
    $shortcut = $shell.CreateShortcut($path)
    $shortcut.TargetPath = $exe
    $shortcut.WorkingDirectory = $Target
    $shortcut.IconLocation = "$exe,0"
    $shortcut.Description = 'Kylo - Tus mascotas, tu hogar'
    $shortcut.Save()
}

Copy-Item (Join-Path $PSScriptRoot 'uninstall.ps1') (Join-Path $Target 'uninstall.ps1') -Force

$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Kylo'
New-Item -Path $key -Force | Out-Null
Set-ItemProperty -Path $key -Name DisplayName -Value 'Kylo'
Set-ItemProperty -Path $key -Name DisplayVersion -Value $Version
Set-ItemProperty -Path $key -Name Publisher -Value 'Kylo'
Set-ItemProperty -Path $key -Name InstallLocation -Value $Target
Set-ItemProperty -Path $key -Name DisplayIcon -Value "$exe,0"
Set-ItemProperty -Path $key -Name UninstallString -Value ('powershell.exe -NoProfile -ExecutionPolicy Bypass -File "{0}\uninstall.ps1"' -f $Target)
New-ItemProperty -Path $key -Name NoModify -Value 1 -PropertyType DWord -Force | Out-Null
New-ItemProperty -Path $key -Name NoRepair -Value 1 -PropertyType DWord -Force | Out-Null

$sizeKb = [Math]::Ceiling((Get-ChildItem $Target -Recurse -File | Measure-Object -Property Length -Sum).Sum / 1KB)
New-ItemProperty -Path $key -Name EstimatedSize -Value ([int]$sizeKb) -PropertyType DWord -Force | Out-Null
'@

$uninstallPs1 = @'
$ErrorActionPreference = 'SilentlyContinue'
$target = Split-Path -Parent $MyInvocation.MyCommand.Path
$desktop = [Environment]::GetFolderPath('Desktop')
$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'

Get-Process -Name Kylo | Stop-Process -Force
Start-Sleep -Milliseconds 500
Remove-Item (Join-Path $desktop 'Kylo.lnk') -Force
Remove-Item (Join-Path $startMenu 'Kylo.lnk') -Force
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Kylo' -Recurse -Force

Start-Process -FilePath $env:ComSpec -ArgumentList "/c timeout /t 2 /nobreak >nul & rmdir /s /q `"$target`"" -WindowStyle Hidden
'@

[System.IO.File]::WriteAllText((Join-Path $PayloadDir 'install.cmd'), $installCmd.Replace("`r`n", "`r`n"), (New-Object System.Text.ASCIIEncoding))
[System.IO.File]::WriteAllText((Join-Path $PayloadDir 'install.ps1'), $installPs1, (New-Object System.Text.UTF8Encoding($false)))
[System.IO.File]::WriteAllText((Join-Path $PayloadDir 'uninstall.ps1'), $uninstallPs1, (New-Object System.Text.UTF8Encoding($false)))

$sed = @"
[Version]
Class=IEXPRESS
SEDVersion=3
[Options]
PackagePurpose=InstallApp
ShowInstallProgramWindow=0
HideExtractAnimation=1
UseLongFileName=1
InsideCompressed=0
CAB_FixedSize=0
CAB_ResvCodeSigning=0
RebootMode=N
InstallPrompt=
DisplayLicense=
FinishMessage=Kylo se ha instalado correctamente.
TargetName=$SetupPath
FriendlyName=Kylo
AppLaunched=install.cmd
PostInstallCmd=<None>
AdminQuietInstCmd=
UserQuietInstCmd=
SourceFiles=SourceFiles
[Strings]
FILE0="$ZipName"
FILE1="install.cmd"
FILE2="install.ps1"
FILE3="uninstall.ps1"
[SourceFiles]
SourceFiles0=$PayloadDir\
[SourceFiles0]
%FILE0%=
%FILE1%=
%FILE2%=
%FILE3%=
"@

[System.IO.File]::WriteAllText($SedPath, $sed, (New-Object System.Text.ASCIIEncoding))

if (Test-Path $SetupPath) { Remove-Item $SetupPath -Force }

Write-Host "Generando $SetupPath ..."
$iexpress = Join-Path $env:WINDIR 'System32\iexpress.exe'
$process = Start-Process -FilePath $iexpress -ArgumentList @('/N', '/Q', $SedPath) -PassThru -Wait
if ($process.ExitCode -ne 0) {
    throw "IExpress falló con código $($process.ExitCode)."
}
if (-not (Test-Path $SetupPath)) {
    throw "IExpress no generó el instalador esperado."
}

$sizeMb = (Get-Item $SetupPath).Length / 1MB
Write-Host ("Instalador listo: {0} ({1:N1} MB)" -f $SetupPath, $sizeMb)
