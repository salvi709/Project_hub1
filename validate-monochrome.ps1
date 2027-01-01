# Monochrome Validation Script
# Run this anytime to verify zero unauthorized colors in codebase

Write-Host "`n════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "   PROJECTFLOW MONOCHROME VALIDATOR" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

$approvedColors = @(
    '#000000',  # Pure Black
    '#050505',  # Mono-5
    '#0A0A0A',  # Deep Black / Mono-10
    '#0F0F0F',  # Darker Grey / Mono-15
    '#101010',  # Mono-16 (Dark theme main bg)
    '#111111',  # Primary Dark
    '#141414',  # Mono-20
    '#161616',  # Mono-22 (Dark theme content)
    '#1A1A1A',  # Charcoal / Mono-26
    '#1C1C1C',  # Mono-28 (Dark theme elevated)
    '#1E1E1E',  # Mono-30
    '#1F1F1F',  # Dark Charcoal
    '#222222',  # Mono-34 (Dark theme secondary)
    '#262626',  # Dark Grey / Mono-38
    '#292929',  # Mono-41 (Dark theme hover)
    '#303030',  # Mono-48 (Dark theme borders)
    '#404040',  # Medium Dark Grey
    '#525252',  # Mono-82 (Light theme secondary text)
    '#595959',  # Tertiary Grey
    '#5C5C5C',  # Mono-92
    '#666666',  # Medium Grey
    '#717171',  # Mono-113
    '#737373',  # Neutral Grey / Mono-115
    '#858585',  # Mono-133 (Muted text)
    '#999999',  # Placeholder Grey
    '#A3A3A3',  # Medium Light Grey
    '#B0B0B0',  # Mono-176 (Dark theme secondary text)
    '#B3B3B3',  # Light Medium Grey
    '#BFBFBF',  # Border Strong
    '#C8C8C8',  # Mono-200
    '#D4D4D4',  # Light Grey
    '#D7D7D7',  # Mono-215
    '#E5E5E5',  # Border Grey / Mono-229
    '#EAEAEA',  # Mono-234 (Light theme hover)
    '#EEEEEE',  # Mono-238 (Light theme subtle dividers)
    '#EFEFEF',  # Tertiary Background
    '#F0F0F0',  # Subtle Border
    '#F2F2F2',  # Mono-242 (Light theme secondary)
    '#F5F5F5',  # Off White / Mono-245
    '#F7F7F7',  # Mono-247 (Light theme main bg)
    '#F8F8F8',  # App Background
    '#FAFAFA',  # Soft White / Mono-250
    '#FCFCFC',  # Subtle Background / Mono-252
    '#FFFFFF'   # Pure White / Mono-255
)

Write-Host "Approved Palette: $($approvedColors.Count) colors" -ForegroundColor Green
Write-Host "$($approvedColors -join ', ')" -ForegroundColor Gray
Write-Host ""

# Scan all source files
$files = Get-ChildItem -Path "src" -Recurse -Include *.tsx,*.ts,*.css | Where-Object { $_.FullName -notmatch 'node_modules' }
Write-Host "Scanning $($files.Count) source files..." -ForegroundColor Yellow
Write-Host ""

$unauthorized = @()
$totalHexColors = 0

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $matches = [regex]::Matches($content, '#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3}(?![0-9A-Fa-f])')
    
    foreach ($match in $matches) {
        $totalHexColors++
        $color = $match.Value.ToUpper()
        
        # Normalize 3-digit hex to 6-digit
        if ($color.Length -eq 4) {
            $normalized = "#$($color[1])$($color[1])$($color[2])$($color[2])$($color[3])$($color[3])"
        } else {
            $normalized = $color
        }
        
        if ($approvedColors -notcontains $normalized) {
            $unauthorized += [PSCustomObject]@{
                File = $file.Name
                Color = $match.Value
                Line = ($content.Substring(0, $match.Index) -split "`n").Count
            }
        }
    }
}

Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "          VALIDATION RESULTS" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
Write-Host "Total hex colors found: $totalHexColors" -ForegroundColor Gray
Write-Host ""

if ($unauthorized.Count -eq 0) {
    Write-Host "✓ PASSED - Zero unauthorized colors!" -ForegroundColor Green
    Write-Host "✓ Application is 100% monochrome" -ForegroundColor Green
    Write-Host ""
    Write-Host "All $totalHexColors hex colors are within the approved palette." -ForegroundColor Gray
} else {
    Write-Host "✗ FAILED - Found $($unauthorized.Count) unauthorized colors:" -ForegroundColor Red
    Write-Host ""
    $unauthorized | Format-Table -Property File, Color, Line -AutoSize
    Write-Host ""
    Write-Host "ACTION REQUIRED: Replace unauthorized colors with monochrome equivalents" -ForegroundColor Yellow
}

Write-Host "`n════════════════════════════════════════`n" -ForegroundColor Cyan

# Return exit code for CI/CD
if ($unauthorized.Count -eq 0) {
    exit 0
} else {
    exit 1
}
