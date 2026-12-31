# Monochrome Validation Script
# Run this anytime to verify zero unauthorized colors in codebase

Write-Host "`n════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "   PROJECTFLOW MONOCHROME VALIDATOR" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

$approvedColors = @(
    '#000000',  # Pure Black
    '#0A0A0A',  # Deep Black
    '#0F0F0F',  # Darker Grey (new)
    '#111111',  # Primary Dark
    '#1A1A1A',  # Charcoal
    '#1F1F1F',  # Dark Charcoal (new)
    '#262626',  # Dark Grey
    '#404040',  # Medium Dark Grey
    '#595959',  # Tertiary Grey (new)
    '#666666',  # Medium Grey (new)
    '#737373',  # Neutral Grey
    '#999999',  # Placeholder Grey (new)
    '#A3A3A3',  # Medium Light Grey
    '#B3B3B3',  # Light Medium Grey (new)
    '#BFBFBF',  # Border Strong (new)
    '#D4D4D4',  # Light Grey
    '#E5E5E5',  # Border Grey
    '#EFEFEF',  # Tertiary Background (new)
    '#F0F0F0',  # Subtle Border (new)
    '#F5F5F5',  # Off White
    '#F8F8F8',  # App Background (new)
    '#FAFAFA',  # Soft White
    '#FCFCFC',  # Subtle Background (new)
    '#FFFFFF'   # Pure White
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
