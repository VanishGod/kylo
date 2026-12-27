param(
    # Misma paleta que scripts/make-icon-from-tabby.ps1 para que el favicon
    # vectorial y el PNG del icono sean idénticos.
    [string]$BackgroundColor = '#33402f',
    [string]$RingColor = '#e5c382',
    [string]$InputFile = 'build\icon-tabby.png',
    [string]$PaletteFile = 'scripts\tabby-palette.json',
    [string]$Output = 'public\favicon.svg'
)

Add-Type -AssemblyName System.Drawing

# El gato del icono antiguo es un sprite de 24x28 bloques de 14 px (bbox
# 88,60 - 423,451). Al ser píxel art duro, se puede reconstruir como SVG
# sin pérdida: un rect por cada tramo horizontal del sprite.

$root = Split-Path -Parent $PSScriptRoot
$sourcePath = Join-Path $root $InputFile
$outputPath = Join-Path $root $Output

if (-not (Test-Path $sourcePath)) { throw "No existe $sourcePath" }

# Misma tabla de recoloreado que el PNG del icono.
$palettePath = Join-Path $root $PaletteFile
if (-not (Test-Path $palettePath)) { throw "No existe $palettePath" }
$paletteJson = Get-Content $palettePath -Raw | ConvertFrom-Json
$palette = @{}
foreach ($property in $paletteJson.PSObject.Properties) {
    if ($property.Name.StartsWith('_')) { continue }
    $palette[$property.Name.ToLowerInvariant()] = $property.Value.ToLowerInvariant()
}

$scale = 2                 # 512 -> 1024, igual que el PNG final
$cell = 14 * $scale        # lado de cada bloque del sprite en el SVG
$gridX = 88
$gridY = 60
$columns = 24
$rows = 28
$size = 1024

# Tonos del icono viejo, usados para distinguir el gato del escenario.
$oldBackground = [System.Drawing.Color]::FromArgb(255, 11, 15, 25)     # #0B0F19
$oldRing = [System.Drawing.Color]::FromArgb(255, 52, 211, 153)         # #34D399

$bgRgb = @($oldBackground.R, $oldBackground.G, $oldBackground.B)
$ringRgb = @($oldRing.R, $oldRing.G, $oldRing.B)
$axisX = $ringRgb[0] - $bgRgb[0]
$axisY = $ringRgb[1] - $bgRgb[1]
$axisZ = $ringRgb[2] - $bgRgb[2]
$axisLength2 = $axisX * $axisX + $axisY * $axisY + $axisZ * $axisZ

# Un bloque pertenece al gato si su color se aleja de la recta fondo -> aro.
function Test-CatPixel([System.Drawing.Color]$pixel) {
    if ($pixel.A -eq 0) { return $false }

    $dx = $pixel.R - $bgRgb[0]
    $dy = $pixel.G - $bgRgb[1]
    $dz = $pixel.B - $bgRgb[2]
    $t = ($dx * $axisX + $dy * $axisY + $dz * $axisZ) / $axisLength2
    if ($t -lt 0) { $t = 0 }
    if ($t -gt 1) { $t = 1 }

    $lx = $bgRgb[0] + $axisX * $t
    $ly = $bgRgb[1] + $axisY * $t
    $lz = $bgRgb[2] + $axisZ * $t

    $distance = [Math]::Sqrt(
        [Math]::Pow($pixel.R - $lx, 2) +
        [Math]::Pow($pixel.G - $ly, 2) +
        [Math]::Pow($pixel.B - $lz, 2)
    )

    return $distance -gt 16
}

$sourceImage = [System.Drawing.Bitmap]::FromFile($sourcePath)

$lines = New-Object System.Collections.Generic.List[string]
$lines.Add('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">')
$lines.Add('  <rect x="20" y="20" width="984" height="984" rx="186" fill="' + $RingColor + '" />')
$lines.Add('  <rect x="46" y="46" width="932" height="932" rx="160" fill="' + $BackgroundColor + '" />')
$lines.Add('  <g shape-rendering="crispEdges">')

for ($row = 0; $row -lt $rows; $row++) {
    $runColor = $null
    $runStart = 0
    $runLength = 0

    for ($column = 0; $column -le $columns; $column++) {
        $color = $null
        if ($column -lt $columns) {
            $sampleX = $gridX + $column * 14 + 7
            $sampleY = $gridY + $row * 14 + 7
            $pixel = $sourceImage.GetPixel($sampleX, $sampleY)
            if (Test-CatPixel $pixel) {
                $color = '#{0:x2}{1:x2}{2:x2}' -f $pixel.R, $pixel.G, $pixel.B
                if ($palette.ContainsKey($color.TrimStart('#'))) {
                    $color = $palette[$color.TrimStart('#')]
                }
            }
        }

        if ($color -eq $runColor) {
            $runLength++
            continue
        }

        if ($null -ne $runColor -and $runLength -gt 0) {
            $x = $gridX * $scale + $runStart * $cell
            $y = $gridY * $scale + $row * $cell
            $width = $runLength * $cell
            $lines.Add('    <rect x="' + $x + '" y="' + $y + '" width="' + $width + '" height="' + $cell + '" fill="' + $runColor + '" />')
        }

        $runColor = $color
        $runStart = $column
        $runLength = 1
    }
}

$lines.Add('  </g>')
$lines.Add('</svg>')

$sourceImage.Dispose()

$outputDir = Split-Path -Parent $outputPath
if (-not (Test-Path $outputDir)) { New-Item -ItemType Directory -Force -Path $outputDir | Out-Null }
$lines | Set-Content $outputPath -Encoding UTF8

Write-Output "Favicon generado: $outputPath ($($lines.Count) líneas)"
