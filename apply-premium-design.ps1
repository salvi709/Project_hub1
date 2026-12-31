# ProjectFlow Premium Design System Application Script
# Systematically updates all components to use premium monochrome tokens

Write-Host "`n════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "   PROJECTFLOW PREMIUM DESIGN SYSTEM" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════`n" -ForegroundColor Cyan

# Token mappings from old to new premium system
$tokenMappings = @{
    # Text tokens - improved hierarchy
    '--ph-text-primary' = '--pf-text-primary'
    '--ph-text-secondary' = '--pf-text-secondary'
    '--ph-text-muted' = '--pf-text-muted'
    '--ph-text-disabled' = '--pf-text-disabled'
    
    # Background tokens - layered system
    '--ph-bg-primary' = '--pf-bg-page'
    '--ph-bg-secondary' = '--pf-bg-secondary'
    '--ph-bg-card' = '--pf-bg-elevated'
    '--ph-bg-elevated' = '--pf-bg-elevated'
    '--ph-bg-hover' = '--pf-bg-hover'
    '--ph-bg-active' = '--pf-bg-active'
    '--ph-bg-sidebar' = '--pf-sidebar-bg'
    
    # Border tokens - clearer hierarchy
    '--ph-border' = '--pf-border-default'
    '--ph-border-strong' = '--pf-border-medium'
    '--ph-border-hover' = '--pf-border-hover'
    '--ph-border-subtle' = '--pf-border-subtle'
    
    # Shadow tokens
    '--ph-shadow-xs' = '--pf-shadow-xs'
    '--ph-shadow-sm' = '--pf-shadow-sm'
    '--ph-shadow-md' = '--pf-shadow-md'
    '--ph-shadow-lg' = '--pf-shadow-lg'
    '--ph-shadow-xl' = '--pf-shadow-xl'
    
    # Component tokens
    '--ph-accent' = '--pf-sidebar-accent-bg'
    '--ph-accent-border' = '--pf-border-focus'
    '--ph-accent-text' = '--pf-sidebar-accent-text'
    '--ph-accent-foreground' = '--pf-button-primary-text'
    
    # Lavender tokens (should be monochrome)
    '--ph-lavender-soft' = '--pf-bg-selected'
    '--ph-lavender-ink' = '--pf-text-primary'
}

$sourceDir = "c:\Users\Sarthak Salvi\.kiro\Project_hub1\src"
$files = Get-ChildItem -Path $sourceDir -Recurse -Include *.tsx,*.ts,*.css | Where-Object { $_.FullName -notmatch 'node_modules' }

$totalReplacements = 0
$filesChanged = 0

Write-Host "Applying premium design token mappings..." -ForegroundColor Yellow
Write-Host ""

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $originalContent = $content
    $fileReplacements = 0
    
    foreach ($oldToken in $tokenMappings.Keys) {
        $newToken = $tokenMappings[$oldToken]
        $pattern = [regex]::Escape($oldToken)
        $count = ([regex]::Matches($content, $pattern)).Count
        if ($count -gt 0) {
            $content = $content -replace $pattern, $newToken
            $fileReplacements += $count
        }
    }
    
    if ($fileReplacements -gt 0) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "✓ $($file.Name): $fileReplacements token updates" -ForegroundColor Green
        $filesChanged++
        $totalReplacements += $fileReplacements
    }
}

Write-Host "`n========================================" -ForegroundColor Cyan
Write-Host "Premium design system application complete!" -ForegroundColor Cyan
Write-Host "Files changed: $filesChanged" -ForegroundColor Yellow
Write-Host "Total token replacements: $totalReplacements" -ForegroundColor Yellow
Write-Host "========================================`n" -ForegroundColor Cyan
