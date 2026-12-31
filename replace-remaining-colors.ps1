# Comprehensive color replacement for complete monochrome transformation
# Maps all remaining unauthorized colors to strict monochrome equivalents

$colorMap = @{
    # Purple/lavender background shades
    '#F7F5FF' = '#FAFAFA'  # Very light purple bg -> Soft White
    '#F7F5FC' = '#FAFAFA'  # Light purple bg -> Soft White
    '#F4EBFF' = '#FAFAFA'  # Light purple bg -> Soft White
    '#EEE8FF' = '#FAFAFA'  # Light purple bg -> Soft White
    '#EFEBF8' = '#FAFAFA'  # Light purple bg -> Soft White
    '#ECE8F5' = '#F5F5F5'  # Purple-tinted bg -> Off White
    '#E5E0F2' = '#F5F5F5'  # Purple-tinted bg -> Off White
    '#E4DBFF' = '#F5F5F5'  # Purple-tinted bg -> Off White
    '#DDD4FC' = '#E5E5E5'  # Medium purple bg -> Border Grey
    '#D5CFE2' = '#E5E5E5'  # Purple grey bg -> Border Grey
    '#C9C0DC' = '#D4D4D4'  # Medium purple grey -> Light Grey
    
    # Purple text/accent shades
    '#9681DF' = '#737373'  # Purple accent -> Neutral Grey
    '#9272E8' = '#737373'  # Purple accent -> Neutral Grey
    '#6B3FA0' = '#262626'  # Dark purple -> Dark Grey
    '#6C687D' = '#404040'  # Purple-grey text -> Medium Dark Grey
    '#5B566D' = '#404040'  # Purple-grey text -> Medium Dark Grey
    '#4A4361' = '#262626'  # Dark purple text -> Dark Grey
    '#948CA8' = '#737373'  # Muted purple -> Neutral Grey
    '#252238' = '#000000'  # Very dark purple -> Pure Black
    
    # Blue shades
    '#4285F4' = '#404040'  # Google blue -> Medium Dark Grey
    '#E8F2FD' = '#FAFAFA'  # Light blue bg -> Soft White
    '#EFF6FE' = '#FAFAFA'  # Very light blue bg -> Soft White
    '#E7F2FF' = '#FAFAFA'  # Light blue bg -> Soft White
    '#ECF4FE' = '#FAFAFA'  # Light blue bg -> Soft White
    '#F1F6FE' = '#FAFAFA'  # Light blue bg -> Soft White
    
    # Green shades
    '#34A853' = '#262626'  # Google green -> Dark Grey
    '#E3F4EC' = '#FAFAFA'  # Light green bg -> Soft White
    '#EAF7F1' = '#FAFAFA'  # Light green bg -> Soft White
    '#EFF9F4' = '#FAFAFA'  # Light green bg -> Soft White
    
    # Orange/yellow shades
    '#FBBC05' = '#404040'  # Google yellow -> Medium Dark Grey
    '#FFE8DC' = '#F5F5F5'  # Light orange bg -> Off White
    '#FDECE2' = '#F5F5F5'  # Light orange bg -> Off White
    '#FDF4EE' = '#F5F5F5'  # Light orange bg -> Off White
    
    # Red/pink shades
    '#EA4335' = '#111111'  # Google red -> Primary Dark
    '#FDF5F6' = '#FAFAFA'  # Very light pink bg -> Soft White
    '#FBDCEB' = '#F5F5F5'  # Light pink bg -> Off White
    '#F5C6CC' = '#E5E5E5'  # Pink bg -> Border Grey
    '#8F1949' = '#262626'  # Dark red -> Dark Grey
    
    # Purple accent shades
    '#F3EFFC' = '#FAFAFA'  # Light purple accent bg -> Soft White
    
    # ComponentShowcase debug colors (replace with monochrome equivalents)
    '#242424' = '#1A1A1A'  # Dark -> Charcoal
    '#353535' = '#262626'  # Medium dark -> Dark Grey
    '#777777' = '#737373'  # Medium grey -> Neutral Grey (already in palette)
    '#B8B8B8' = '#A3A3A3'  # Light grey -> Medium Light Grey
    '#DCDCDC' = '#D4D4D4'  # Very light grey -> Light Grey
    '#F3F3F3' = '#F5F5F5'  # Almost white -> Off White
    '#F8F8F8' = '#FAFAFA'  # Almost white -> Soft White
}

$sourceDir = "c:\Users\Sarthak Salvi\.kiro\Project_hub1\src"
$files = Get-ChildItem -Path $sourceDir -Recurse -Include *.tsx,*.ts,*.css | Where-Object { $_.FullName -notmatch 'node_modules' }

$totalReplacements = 0
$filesChanged = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    $fileReplacements = 0
    
    foreach ($color in $colorMap.Keys) {
        $newColor = $colorMap[$color]
        # Case-insensitive replacement
        $pattern = [regex]::Escape($color)
        $count = ([regex]::Matches($content, $pattern, [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)).Count
        if ($count -gt 0) {
            $content = [regex]::Replace($content, $pattern, $newColor, [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
            $fileReplacements += $count
        }
    }
    
    if ($fileReplacements -gt 0) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "✓ $($file.Name): $fileReplacements replacements" -ForegroundColor Green
        $filesChanged++
        $totalReplacements += $fileReplacements
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Color replacement complete!" -ForegroundColor Cyan
Write-Host "Files changed: $filesChanged" -ForegroundColor Yellow
Write-Host "Total replacements: $totalReplacements" -ForegroundColor Yellow
Write-Host "========================================" -ForegroundColor Cyan
