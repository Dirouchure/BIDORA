# BIDORA Database Fix Script
# This script helps fix foreign key constraint errors

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "BIDORA Database Fix Utility" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

$databasePath = $PSScriptRoot
$fixScript = Join-Path $databasePath "FIX_Foreign_Keys.sql"

if (-not (Test-Path $fixScript)) {
    Write-Host "ERROR: FIX_Foreign_Keys.sql not found!" -ForegroundColor Red
    Write-Host "Expected location: $fixScript" -ForegroundColor Yellow
    exit 1
}

Write-Host "Database Fix Options:" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. Open FIX_Foreign_Keys.sql in SSMS (Recommended)" -ForegroundColor White
Write-Host "2. Show SQL script content" -ForegroundColor White
Write-Host "3. Copy script path to clipboard" -ForegroundColor White
Write-Host "4. Exit" -ForegroundColor White
Write-Host ""

$choice = Read-Host "Enter your choice (1-4)"

switch ($choice) {
    "1" {
        Write-Host ""
        Write-Host "Opening FIX_Foreign_Keys.sql in SSMS..." -ForegroundColor Green
        Write-Host ""
        Write-Host "INSTRUCTIONS:" -ForegroundColor Yellow
        Write-Host "1. Connect to your SQL Server instance" -ForegroundColor White
        Write-Host "2. Make sure BIDORA database exists" -ForegroundColor White
        Write-Host "3. Execute the script (F5 or Execute button)" -ForegroundColor White
        Write-Host ""
        
        # Try to open in SSMS
        try {
            Start-Process $fixScript
        } catch {
            Write-Host "Could not open SSMS automatically." -ForegroundColor Yellow
            Write-Host "Please open this file manually:" -ForegroundColor White
            Write-Host $fixScript -ForegroundColor Cyan
        }
    }
    
    "2" {
        Write-Host ""
        Write-Host "===== FIX_Foreign_Keys.sql Content =====" -ForegroundColor Cyan
        Get-Content $fixScript | Write-Host
        Write-Host ""
        Write-Host "===== End of Script =====" -ForegroundColor Cyan
    }
    
    "3" {
        Set-Clipboard -Value $fixScript
        Write-Host ""
        Write-Host "✓ Script path copied to clipboard!" -ForegroundColor Green
        Write-Host "Paste it into SSMS: File > Open > File..." -ForegroundColor White
        Write-Host ""
    }
    
    "4" {
        Write-Host "Exiting..." -ForegroundColor Gray
        exit 0
    }
    
    default {
        Write-Host ""
        Write-Host "Invalid choice!" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "For detailed instructions, see:" -ForegroundColor Yellow
Write-Host "database/DATABASE_SETUP_GUIDE.md" -ForegroundColor White
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""
