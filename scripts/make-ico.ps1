param(
    [string]$Source = '',
    [string]$Output = '',
    [string]$Sizes = '16,24,32,48,64,128,256'
)

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$sourcePath = if ($Source) { $Source } else { Join-Path $root 'build/icon.png' }
$outputPath = if ($Output) { $Output } else { Join-Path $root 'build/icon.ico' }

if (-not (Test-Path $sourcePath)) {
    throw "No existe $sourcePath. Ejecuta antes scripts/make-icon.ps1."
}

$iconSizes = $Sizes.Split(',') | ForEach-Object { [int]$_.Trim() }
$iconSource = [System.Drawing.Bitmap]::FromFile((Resolve-Path $sourcePath))
$frames = @()

try {
    foreach ($size in $iconSizes) {
        $bitmap = New-Object System.Drawing.Bitmap $size, $size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
        try {
            $graphics.Clear([System.Drawing.Color]::Transparent)
            $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
            $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
            $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
            $graphics.DrawImage($iconSource, 0, 0, $size, $size)
        } finally {
            $graphics.Dispose()
        }

        $rect = New-Object System.Drawing.Rectangle 0, 0, $size, $size
        $data = $bitmap.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        try {
            $stride = $data.Stride
            $raw = New-Object byte[] ($stride * $size)
            [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $raw, 0, $raw.Length)
        } finally {
            $bitmap.UnlockBits($data)
        }

        # Los mapas de bits de Windows guardan las filas de abajo hacia arriba.
        $xor = New-Object byte[] ($size * $size * 4)
        for ($y = 0; $y -lt $size; $y++) {
            [Array]::Copy($raw, ($size - $y - 1) * $stride, $xor, $y * $size * 4, $size * 4)
        }

        # Máscara AND a cero: la transparencia la define el canal alfa.
        $maskStride = [Math]::Floor(($size + 31) / 32) * 4
        $andMask = New-Object byte[] ($maskStride * $size)

        $frames += [pscustomobject]@{
            Size      = $size
            Xor       = $xor
            AndMask   = $andMask
            ImageSize = 40 + $xor.Length + $andMask.Length
        }

        $bitmap.Dispose()
    }
} finally {
    $iconSource.Dispose()
}

$stream = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter($stream)

try {
    $writer.Write([UInt16]0)                 # reservado
    $writer.Write([UInt16]1)                 # tipo: icono
    $writer.Write([UInt16]$frames.Count)

    $offset = 6 + (16 * $frames.Count)
    foreach ($frame in $frames) {
        $dimension = if ($frame.Size -ge 256) { 0 } else { $frame.Size }
        $writer.Write([byte]$dimension)
        $writer.Write([byte]$dimension)
        $writer.Write([byte]0)               # colores de paleta
        $writer.Write([byte]0)               # reservado
        $writer.Write([UInt16]1)             # planos
        $writer.Write([UInt16]32)            # bits por píxel
        $writer.Write([UInt32]$frame.ImageSize)
        $writer.Write([UInt32]$offset)
        $offset += $frame.ImageSize
    }

    foreach ($frame in $frames) {
        $writer.Write([UInt32]40)            # tamaño del BITMAPINFOHEADER
        $writer.Write([Int32]$frame.Size)
        $writer.Write([Int32]($frame.Size * 2))
        $writer.Write([UInt16]1)
        $writer.Write([UInt16]32)
        $writer.Write([UInt32]0)             # sin compresión
        $writer.Write([UInt32]($frame.Xor.Length + $frame.AndMask.Length))
        $writer.Write([Int32]0)
        $writer.Write([Int32]0)
        $writer.Write([UInt32]0)
        $writer.Write([UInt32]0)
        $writer.Write($frame.Xor)
        $writer.Write($frame.AndMask)
    }

    $writer.Flush()
    [System.IO.File]::WriteAllBytes($outputPath, $stream.ToArray())
    Write-Output "Icono ICO creado: $outputPath"
} finally {
    $writer.Dispose()
    $stream.Dispose()
}
