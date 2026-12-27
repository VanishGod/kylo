Add-Type -AssemblyName System.Drawing

# Icono cozy de Kylo: cuadrado arcilla, gato de papel crema y una ramita de salvia.
# Se dibuja a 1024 px y se reduce después a PNG/ICO para que los bordes queden limpios.

$root = Split-Path -Parent $PSScriptRoot
$outputDir = Join-Path $root 'build'
$outputPath = Join-Path $outputDir 'icon.png'
New-Item -ItemType Directory -Force -Path $outputDir | Out-Null

function New-RoundedPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $d = $r * 2
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function Draw-Leaf($graphics, $brush, [single]$x, [single]$y, [single]$angle) {
    $state = $graphics.Save()
    try {
        $graphics.TranslateTransform($x, $y)
        $graphics.RotateTransform($angle)
        $graphics.FillEllipse($brush, -33, -12, 66, 24)
    } finally {
        $graphics.Restore($state)
    }
}

$bitmap = New-Object System.Drawing.Bitmap 1024, 1024, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)

try {
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $graphics.Clear([System.Drawing.Color]::Transparent)

    # Fondo arcilla con degradado cálido.
    $bgRect = New-Object System.Drawing.Rectangle 40, 40, 944, 944
    $bgPath = New-RoundedPath 40 40 944 944 214
    $bgBrush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $bgRect,
        [System.Drawing.Color]::FromArgb(255, 206, 137, 109),
        [System.Drawing.Color]::FromArgb(255, 168, 88, 67),
        70
    )
    $graphics.FillPath($bgBrush, $bgPath)

    # Filo interior crema.
    $innerPath = New-RoundedPath 72 72 880 880 190
    $innerPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(70, 255, 244, 224)), 8
    $graphics.DrawPath($innerPen, $innerPath)

    # Sombra cálida bajo la cara.
    $shadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(28, 92, 44, 32))
    $graphics.FillEllipse($shadow, 238, 718, 548, 96)
    $shadow.Dispose()

    # Orejas internas.
    $innerEarBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 232, 164, 142))
    $earL = New-Object System.Drawing.Drawing2D.GraphicsPath
    $earL.AddPolygon(@(
        (New-Object System.Drawing.PointF 322, 402),
        (New-Object System.Drawing.PointF 398, 442),
        (New-Object System.Drawing.PointF 344, 456)
    ))
    $earR = New-Object System.Drawing.Drawing2D.GraphicsPath
    $earR.AddPolygon(@(
        (New-Object System.Drawing.PointF 702, 402),
        (New-Object System.Drawing.PointF 626, 442),
        (New-Object System.Drawing.PointF 680, 456)
    ))
    $graphics.FillPath($innerEarBrush, $earL)
    $graphics.FillPath($innerEarBrush, $earR)

    # Cabeza del gato con orejas redondeadas.
    $head = New-Object System.Drawing.Drawing2D.GraphicsPath
    $head.StartFigure()
    $head.AddBezier(250, 585, 258, 505, 266, 435, 282, 372)
    $head.AddBezier(282, 372, 286, 350, 306, 342, 326, 352)
    $head.AddBezier(326, 352, 360, 382, 396, 414, 432, 440)
    $head.AddBezier(432, 440, 470, 406, 554, 406, 592, 440)
    $head.AddBezier(592, 440, 628, 414, 664, 382, 698, 352)
    $head.AddBezier(698, 352, 718, 342, 738, 350, 742, 372)
    $head.AddBezier(742, 372, 758, 435, 766, 505, 774, 585)
    $head.AddBezier(774, 585, 790, 668, 722, 744, 620, 768)
    $head.AddBezier(620, 768, 560, 782, 464, 782, 404, 768)
    $head.AddBezier(404, 768, 302, 744, 234, 668, 250, 585)
    $head.CloseFigure()

    $cream = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 255, 249, 238))
    $graphics.FillPath($cream, $head)

    # Contorno de tinta cálida.
    $inkPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 74, 58, 46)), 20
    $inkPen.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
    $inkPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $inkPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $graphics.DrawPath($inkPen, $head)

    # Mejillas sonrosadas.
    $blush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(74, 217, 134, 111))
    $graphics.FillEllipse($blush, 316, 632, 68, 36)
    $graphics.FillEllipse($blush, 640, 632, 68, 36)
    $blush.Dispose()

    # Ojos cerrados y felices.
    $eyePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 74, 58, 46)), 17
    $eyePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $eyePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $eyes = New-Object System.Drawing.Drawing2D.GraphicsPath
    $eyes.AddArc(364, 552, 96, 66, 200, 140)
    $eyes.StartFigure()
    $eyes.AddArc(564, 552, 96, 66, 200, 140)
    $graphics.DrawPath($eyePen, $eyes)

    # Nariz y boca.
    $noseBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 208, 121, 98))
    $nose = New-Object System.Drawing.Drawing2D.GraphicsPath
    $nose.AddBezier(486, 636, 500, 631, 524, 631, 538, 636)
    $nose.AddBezier(538, 636, 536, 652, 524, 664, 512, 669)
    $nose.AddBezier(512, 669, 500, 664, 488, 652, 486, 636)
    $nose.CloseFigure()
    $graphics.FillPath($noseBrush, $nose)

    $mouthPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 74, 58, 46)), 9
    $mouthPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $mouthPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $mouth = New-Object System.Drawing.Drawing2D.GraphicsPath
    $mouth.AddLine(512, 666, 512, 682)
    $mouth.StartFigure()
    $mouth.AddBezier(512, 682, 512, 694, 498, 700, 482, 696)
    $mouth.StartFigure()
    $mouth.AddBezier(512, 682, 512, 694, 526, 700, 542, 696)
    $graphics.DrawPath($mouthPen, $mouth)

    # Bigotes suaves.
    $whiskerPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(150, 106, 90, 77)), 7
    $whiskerPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $whiskerPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    foreach ($line in @(
        @(400, 646, 296, 626),
        @(396, 666, 286, 666),
        @(398, 686, 292, 706),
        @(624, 646, 728, 626),
        @(628, 666, 738, 666),
        @(626, 686, 732, 706)
    )) {
        $graphics.DrawLine($whiskerPen, $line[0], $line[1], $line[2], $line[3])
    }

    # Ramita de salvia en la esquina inferior derecha.
    $stemPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 104, 121, 88)), 12
    $stemPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $stemPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
    $stem = New-Object System.Drawing.Drawing2D.GraphicsPath
    $stem.AddBezier(812, 874, 842, 860, 872, 830, 900, 784)
    $graphics.DrawPath($stemPen, $stem)

    $leafBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 143, 163, 122))
    Draw-Leaf $graphics $leafBrush 838 848 -35
    Draw-Leaf $graphics $leafBrush 860 828 -42
    Draw-Leaf $graphics $leafBrush 882 806 -48
    Draw-Leaf $graphics $leafBrush 846 830 58
    Draw-Leaf $graphics $leafBrush 868 806 52
    $leafBrush.Dispose()

    $bitmap.Save($outputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output "Icono PNG creado: $outputPath"
} finally {
    $graphics.Dispose()
    $bitmap.Dispose()
}
