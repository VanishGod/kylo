Add-Type -AssemblyName System.Drawing

# Genera los iconos de Android a partir del icono cozy de Kylo.
# - ic_launcher.png / ic_launcher_round.png: iconos legacy por densidad.
# - ic_launcher_foreground.png: capa frontal del icono adaptativo (Android 8+).

$root = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $root 'build\icon.png'
$resDir = Join-Path $root 'android\app\src\main\res'

if (-not (Test-Path $sourcePath)) {
    throw "No existe $sourcePath. Genera antes el icono con scripts/make-icon.ps1."
}

$source = [System.Drawing.Image]::FromFile($sourcePath)

function New-ResizedBitmap([System.Drawing.Image]$image, [int]$size) {
    $bitmap = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    try {
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.Clear([System.Drawing.Color]::Transparent)
        $graphics.DrawImage($image, 0, 0, $size, $size)
    } finally {
        $graphics.Dispose()
    }
    return $bitmap
}

function New-RoundBitmap([System.Drawing.Image]$image, [int]$size) {
    $bitmap = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    try {
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $graphics.Clear([System.Drawing.Color]::Transparent)
        $path = New-Object System.Drawing.Drawing2D.GraphicsPath
        $path.AddEllipse(0, 0, $size, $size)
        $graphics.SetClip($path)
        # Rellena el círculo con el arcilla del icono para que no queden esquinas transparentes.
        $fill = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 201, 138, 109))
        $graphics.FillPath($fill, $path)
        $fill.Dispose()
        $graphics.DrawImage($image, 0, 0, $size, $size)
        $path.Dispose()
    } finally {
        $graphics.Dispose()
    }
    return $bitmap
}

$densities = @(
    @{ Name = 'mdpi'; Legacy = 48; Adaptive = 108 },
    @{ Name = 'hdpi'; Legacy = 72; Adaptive = 162 },
    @{ Name = 'xhdpi'; Legacy = 96; Adaptive = 216 },
    @{ Name = 'xxhdpi'; Legacy = 144; Adaptive = 324 },
    @{ Name = 'xxxhdpi'; Legacy = 192; Adaptive = 432 }
)

try {
    foreach ($density in $densities) {
        $dir = Join-Path $resDir ("mipmap-" + $density.Name)
        New-Item -ItemType Directory -Force -Path $dir | Out-Null

        $square = New-ResizedBitmap $source $density.Legacy
        try { $square.Save((Join-Path $dir 'ic_launcher.png'), [System.Drawing.Imaging.ImageFormat]::Png) } finally { $square.Dispose() }

        $round = New-RoundBitmap $source $density.Legacy
        try { $round.Save((Join-Path $dir 'ic_launcher_round.png'), [System.Drawing.Imaging.ImageFormat]::Png) } finally { $round.Dispose() }

        $foreground = New-ResizedBitmap $source $density.Adaptive
        try { $foreground.Save((Join-Path $dir 'ic_launcher_foreground.png'), [System.Drawing.Imaging.ImageFormat]::Png) } finally { $foreground.Dispose() }
    }

    # El fondo adaptativo usa el arcilla medio del icono para que no haya bordes duros.
    $backgroundFile = Join-Path $resDir 'values\ic_launcher_background.xml'
    @'
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#C98A6D</color>
</resources>
'@ | Set-Content -Path $backgroundFile -Encoding UTF8

    Write-Output 'Iconos de Android generados en android/app/src/main/res.'
} finally {
    $source.Dispose()
}
