param(
    # Colores del fondo y del aro, a juego con la paleta cozy.
    [string]$BackgroundColor = '#33402f',
    [string]$RingColor = '#e5c382',
    [string]$InputFile = 'build\icon-tabby.png',
    [string]$PaletteFile = 'scripts\tabby-palette.json',
    [string]$Output = 'build\icon.png'
)

Add-Type -AssemblyName System.Drawing

# El icono antiguo es pixel art duro: gato barcino, fondo azul noche y un aro verde.
# Conservamos la forma del gato exacta y redibujamos el fondo: un cuadrado
# redondeado salvia con un aro de miel. La paleta del barcino pasa de naranja a
# gris y marrón mediante scripts/tabby-palette.json, que también usa el favicon.

$root = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $root $InputFile
$outputPath = Join-Path $root $Output

if (-not (Test-Path $sourcePath)) { throw "No existe $sourcePath" }

# Tabla de recoloreado del gato: clave = color original, valor = color nuevo.
$palettePath = Join-Path $root $PaletteFile
if (-not (Test-Path $palettePath)) { throw "No existe $palettePath" }
$paletteJson = Get-Content $palettePath -Raw | ConvertFrom-Json
$palette = @{}
foreach ($property in $paletteJson.PSObject.Properties) {
    if ($property.Name.StartsWith('_')) { continue }
    $palette[$property.Name.ToLowerInvariant()] = $property.Value.ToLowerInvariant()
}

function Get-TabbyColor([System.Drawing.Color]$pixel) {
    $key = '{0:x2}{1:x2}{2:x2}' -f $pixel.R, $pixel.G, $pixel.B
    if ($palette.ContainsKey($key)) { return (HexToColor $palette[$key]) }
    return $pixel
}

function HexToColor([string]$hex) {
    $hex = $hex.TrimStart('#')
    return [System.Drawing.Color]::FromArgb(
        255,
        [Convert]::ToInt32($hex.Substring(0, 2), 16),
        [Convert]::ToInt32($hex.Substring(2, 2), 16),
        [Convert]::ToInt32($hex.Substring(4, 2), 16)
    )
}

# Tonos del icono viejo: fondo azul noche y aro verde menta.
$oldBackground = [System.Drawing.Color]::FromArgb(255, 11, 15, 25)     # #0B0F19
$oldRing = [System.Drawing.Color]::FromArgb(255, 52, 211, 153)         # #34D399

$newBackground = HexToColor $BackgroundColor
$newRing = HexToColor $RingColor

$bgRgb = @($oldBackground.R, $oldBackground.G, $oldBackground.B)
$ringRgb = @($oldRing.R, $oldRing.G, $oldRing.B)

$axisX = $ringRgb[0] - $bgRgb[0]
$axisY = $ringRgb[1] - $bgRgb[1]
$axisZ = $ringRgb[2] - $bgRgb[2]
$axisLength2 = $axisX * $axisX + $axisY * $axisY + $axisZ * $axisZ

$sourceImage = [System.Drawing.Bitmap]::FromFile($sourcePath)
$width = $sourceImage.Width
$height = $sourceImage.Height

# 1. Extraer el gato. Todo lo que cae sobre la recta fondo -> aro (fondo, aro y halo)
#    se considera escenario y se queda fuera del sprite.
$sprite = New-Object System.Drawing.Bitmap $width, $height, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$minX = $width; $maxX = -1; $minY = $height; $maxY = -1; $catPixels = 0
$unmapped = @{}

for ($y = 0; $y -lt $height; $y++) {
    for ($x = 0; $x -lt $width; $x++) {
        # El gato ocupa el centro; lo demás es escenario (aro, fondo y halo).
        if ($x -lt 70 -or $x -gt 445 -or $y -lt 45 -or $y -gt 468) { continue }

        $c = $sourceImage.GetPixel($x, $y)
        if ($c.A -eq 0) { continue }

        $dx = $c.R - $bgRgb[0]
        $dy = $c.G - $bgRgb[1]
        $dz = $c.B - $bgRgb[2]
        $t = ($dx * $axisX + $dy * $axisY + $dz * $axisZ) / $axisLength2
        if ($t -lt 0) { $t = 0 }
        if ($t -gt 1) { $t = 1 }

        $lx = $bgRgb[0] + $axisX * $t
        $ly = $bgRgb[1] + $axisY * $t
        $lz = $bgRgb[2] + $axisZ * $t
        $dist = [Math]::Sqrt(
            [Math]::Pow($c.R - $lx, 2) +
            [Math]::Pow($c.G - $ly, 2) +
            [Math]::Pow($c.B - $lz, 2)
        )

        if ($dist -gt 16) {
            $sprite.SetPixel($x, $y, (Get-TabbyColor $c))
            $catPixels++
            $colorKey = '{0:x2}{1:x2}{2:x2}' -f $c.R, $c.G, $c.B
            if (-not $palette.ContainsKey($colorKey)) { $unmapped[$colorKey] = $true }
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

# 2. Lienzo nuevo a 1024. Misma composición que el icono anterior: aro grueso y
#    gato centrado, pero con medidas limpias en lugar del borde pixelado.
$size = 1024
$scale = 2
$outerInset = 20
$ringWidth = 26
$outerRadius = 186
$innerRadius = $outerRadius - $ringWidth

$canvas = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($canvas)
try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::NearestNeighbor
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
    $graphics.Clear([System.Drawing.Color]::Transparent)

    # Aro exterior.
    $outer = New-Object System.Drawing.Drawing2D.GraphicsPath
    $outer.AddArc($outerInset, $outerInset, $outerRadius * 2, $outerRadius * 2, 180, 90)
    $outer.AddArc($size - $outerInset - $outerRadius * 2, $outerInset, $outerRadius * 2, $outerRadius * 2, 270, 90)
    $outer.AddArc($size - $outerInset - $outerRadius * 2, $size - $outerInset - $outerRadius * 2, $outerRadius * 2, $outerRadius * 2, 0, 90)
    $outer.AddArc($outerInset, $size - $outerInset - $outerRadius * 2, $outerRadius * 2, $outerRadius * 2, 90, 90)
    $outer.CloseFigure()
    $ringBrush = New-Object System.Drawing.SolidBrush $newRing
    $graphics.FillPath($ringBrush, $outer)

    # Interior.
    $innerInset = $outerInset + $ringWidth
    $inner = New-Object System.Drawing.Drawing2D.GraphicsPath
    $inner.AddArc($innerInset, $innerInset, $innerRadius * 2, $innerRadius * 2, 180, 90)
    $inner.AddArc($size - $innerInset - $innerRadius * 2, $innerInset, $innerRadius * 2, $innerRadius * 2, 270, 90)
    $inner.AddArc($size - $innerInset - $innerRadius * 2, $size - $innerInset - $innerRadius * 2, $innerRadius * 2, $innerRadius * 2, 0, 90)
    $inner.AddArc($innerInset, $size - $innerInset - $innerRadius * 2, $innerRadius * 2, $innerRadius * 2, 90, 90)
    $inner.CloseFigure()
    $backgroundBrush = New-Object System.Drawing.SolidBrush $newBackground
    $graphics.FillPath($backgroundBrush, $inner)

    # 3. Pegar el gato en su sitio original, duplicado a 1024 sin suavizar.
    $graphics.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceOver
    $spriteWidth = $maxX - $minX + 1
    $spriteHeight = $maxY - $minY + 1
    $destination = New-Object System.Drawing.Rectangle ($minX * $scale), ($minY * $scale), ($spriteWidth * $scale), ($spriteHeight * $scale)
    $graphics.DrawImage($sprite, $destination, $minX, $minY, $spriteWidth, $spriteHeight, [System.Drawing.GraphicsUnit]::Pixel)

    $ringBrush.Dispose()
    $backgroundBrush.Dispose()
    $outer.Dispose()
    $inner.Dispose()
}
finally {
    $graphics.Dispose()
}

$outputDir = Split-Path -Parent $outputPath
if (-not (Test-Path $outputDir)) { New-Item -ItemType Directory -Force -Path $outputDir | Out-Null }
$canvas.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)

$canvas.Dispose()
$sprite.Dispose()
$sourceImage.Dispose()

Write-Output "Icono generado: $outputPath"
Write-Output "Gato: $spriteWidth x $spriteHeight px, $catPixels píxeles intactos (bbox $minX,$minY - $maxX,$maxY)"
if ($unmapped.Count -gt 0) {
    Write-Warning ("Colores del gato sin traducir: " + (($unmapped.Keys | Sort-Object) -join ', '))
}
