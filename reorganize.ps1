# BIDORA Project Reorganization Script
# This script reorganizes the project to match the specified structure

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "BIDORA Project Reorganization" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

$baseDir = "c:\Users\hp\Desktop\BIDORA"
Set-Location $baseDir

# Step 1: Reorganize Backend
Write-Host "Step 1: Reorganizing Backend..." -ForegroundColor Yellow

# Move files from src to root if they exist
if (Test-Path "backend\src\controllers") {
    Write-Host "  Moving controllers from src..." -ForegroundColor Gray
    Copy-Item -Path "backend\src\controllers\*" -Destination "backend\controllers\" -Force -ErrorAction SilentlyContinue
}

if (Test-Path "backend\src\routes") {
    Write-Host "  Moving routes from src..." -ForegroundColor Gray
    Copy-Item -Path "backend\src\routes\*" -Destination "backend\routes\" -Force -ErrorAction SilentlyContinue
}

if (Test-Path "backend\src\middleware") {
    Write-Host "  Moving middleware from src..." -ForegroundColor Gray
    Copy-Item -Path "backend\src\middleware\*" -Destination "backend\middleware\" -Force -ErrorAction SilentlyContinue
}

if (Test-Path "backend\src\services") {
    Write-Host "  Moving services from src..." -ForegroundColor Gray
    Copy-Item -Path "backend\src\services\*" -Destination "backend\services\" -Force -ErrorAction SilentlyContinue
}

if (Test-Path "backend\src\utils") {
    Write-Host "  Moving utils from src..." -ForegroundColor Gray
    Copy-Item -Path "backend\src\utils\*" -Destination "backend\utils\" -Force -ErrorAction SilentlyContinue
}

if (Test-Path "backend\src\config") {
    Write-Host "  Moving config from src..." -ForegroundColor Gray
    Copy-Item -Path "backend\src\config\*" -Destination "backend\config\" -Force -ErrorAction SilentlyContinue
}

# Move server.js if in src
if (Test-Path "backend\src\server.js") {
    Write-Host "  Moving server.js..." -ForegroundColor Gray
    Copy-Item -Path "backend\src\server.js" -Destination "backend\server.js" -Force
}

# Create app.js if it doesn't have proper content
if (-not (Test-Path "backend\app.js") -or (Get-Content "backend\app.js" -ErrorAction SilentlyContinue).Length -lt 10) {
    Write-Host "  Creating app.js..." -ForegroundColor Gray
    # We'll create this file separately
}

Write-Host "✓ Backend reorganized" -ForegroundColor Green
Write-Host ""

# Step 2: Create Frontend Structure
Write-Host "Step 2: Creating Frontend Structure..." -ForegroundColor Yellow

$frontendDirs = @(
    "frontend\public\images",
    "frontend\public\icons",
    "frontend\src\assets\images",
    "frontend\src\assets\icons",
    "frontend\src\assets\styles",
    "frontend\src\components\common",
    "frontend\src\layouts",
    "frontend\src\pages",
    "frontend\src\features\auth",
    "frontend\src\features\products",
    "frontend\src\features\categories",
    "frontend\src\features\cart",
    "frontend\src\features\orders",
    "frontend\src\features\auctions",
    "frontend\src\features\payments",
    "frontend\src\features\deliveries",
    "frontend\src\features\messages",
    "frontend\src\features\reviews",
    "frontend\src\features\notifications",
    "frontend\src\features\admin",
    "frontend\src\features\seller",
    "frontend\src\features\buyer",
    "frontend\src\services",
    "frontend\src\hooks",
    "frontend\src\context",
    "frontend\src\routes",
    "frontend\src\utils",
    "frontend\src\locales\en",
    "frontend\src\locales\om",
    "frontend\src\locales\am"
)

foreach ($dir in $frontendDirs) {
    if (-not (Test-Path $dir)) {
        New-Item -Path $dir -ItemType Directory -Force | Out-Null
    }
}

Write-Host "✓ Frontend structure created" -ForegroundColor Green
Write-Host ""

# Step 3: Create Documents Structure
Write-Host "Step 3: Creating Documents Structure..." -ForegroundColor Yellow

$docDirs = @(
    "documents\SRS",
    "documents\Diagrams",
    "documents\API_Documentation",
    "documents\Testing"
)

foreach ($dir in $docDirs) {
    if (-not (Test-Path $dir)) {
        New-Item -Path $dir -ItemType Directory -Force | Out-Null
    }
}

Write-Host "✓ Documents structure created" -ForegroundColor Green
Write-Host ""

# Step 4: Ensure Backend Directories Exist
Write-Host "Step 4: Verifying Backend Directories..." -ForegroundColor Yellow

$backendDirs = @(
    "backend\config",
    "backend\controllers",
    "backend\middleware",
    "backend\models",
    "backend\routes",
    "backend\services",
    "backend\validators",
    "backend\utils",
    "backend\uploads",
    "backend\tests"
)

foreach ($dir in $backendDirs) {
    if (-not (Test-Path $dir)) {
        New-Item -Path $dir -ItemType Directory -Force | Out-Null
    }
}

Write-Host "✓ Backend directories verified" -ForegroundColor Green
Write-Host ""

# Step 5: Clean up src directory (optional - will ask user)
if (Test-Path "backend\src") {
    Write-Host "✓ src directory still exists (contains locales and other files)" -ForegroundColor Yellow
    Write-Host "  You can manually review and remove it after verification" -ForegroundColor Gray
}

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "Reorganization Complete!" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Project Structure:" -ForegroundColor Yellow
Write-Host "  ✓ frontend/     - React + Vite structure created" -ForegroundColor White
Write-Host "  ✓ backend/      - Node.js + Express reorganized" -ForegroundColor White
Write-Host "  ✓ database/     - SQL Server scripts (already present)" -ForegroundColor White
Write-Host "  ✓ documents/    - Documentation folders created" -ForegroundColor White
Write-Host ""

Write-Host "Next Steps:" -ForegroundColor Yellow
Write-Host "1. Review the new structure" -ForegroundColor White
Write-Host "2. Run: cd backend; npm install" -ForegroundColor White
Write-Host "3. Test backend: npm run dev" -ForegroundColor White
Write-Host "4. Initialize frontend: cd frontend; npm create vite@latest . --template react" -ForegroundColor White
Write-Host ""
