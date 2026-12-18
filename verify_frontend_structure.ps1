# BIDORA Frontend Structure Verification

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "BIDORA Frontend Structure Check" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

$frontendPath = "c:\Users\hp\Desktop\BIDORA\frontend"

# Required structure
$requiredDirs = @(
    "public\images",
    "public\icons",
    "src\assets\images",
    "src\assets\icons",
    "src\assets\styles",
    "src\components\common",
    "src\layouts",
    "src\pages",
    "src\features\auth",
    "src\features\products",
    "src\features\categories",
    "src\features\cart",
    "src\features\orders",
    "src\features\auctions",
    "src\features\payments",
    "src\features\deliveries",
    "src\features\messages",
    "src\features\reviews",
    "src\features\notifications",
    "src\features\admin",
    "src\features\seller",
    "src\features\buyer",
    "src\services",
    "src\hooks",
    "src\context",
    "src\routes",
    "src\utils",
    "src\locales\en",
    "src\locales\om",
    "src\locales\am"
)

$requiredFiles = @(
    "package.json",
    "vite.config.js",
    "index.html",
    ".env",
    "src\main.jsx",
    "src\App.jsx",
    "src\index.css",
    "src\components\Navbar.jsx",
    "src\components\Footer.jsx",
    "src\components\Sidebar.jsx",
    "src\components\Loader.jsx",
    "src\components\ProtectedRoute.jsx",
    "src\layouts\MainLayout.jsx",
    "src\layouts\AuthLayout.jsx",
    "src\layouts\AdminLayout.jsx",
    "src\pages\Home.jsx",
    "src\pages\About.jsx",
    "src\pages\Contact.jsx",
    "src\pages\Login.jsx",
    "src\pages\Register.jsx",
    "src\pages\Dashboard.jsx",
    "src\pages\NotFound.jsx",
    "src\routes\AppRoutes.jsx",
    "src\services\api.js",
    "src\services\authService.js",
    "src\services\productService.js"
)

Write-Host "Checking Directories..." -ForegroundColor Yellow
Write-Host ""

$missingDirs = @()
foreach ($dir in $requiredDirs) {
    $path = Join-Path $frontendPath $dir
    if (Test-Path $path) {
        Write-Host "  ✓ $dir" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $dir" -ForegroundColor Red
        $missingDirs += $dir
    }
}

Write-Host ""
Write-Host "Checking Files..." -ForegroundColor Yellow
Write-Host ""

$missingFiles = @()
foreach ($file in $requiredFiles) {
    $path = Join-Path $frontendPath $file
    if (Test-Path $path) {
        Write-Host "  ✓ $file" -ForegroundColor Green
    } else {
        Write-Host "  ✗ $file" -ForegroundColor Red
        $missingFiles += $file
    }
}

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "Summary" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

$totalDirs = $requiredDirs.Count
$existingDirs = $totalDirs - $missingDirs.Count
$totalFiles = $requiredFiles.Count
$existingFiles = $totalFiles - $missingFiles.Count

Write-Host "Directories: $existingDirs/$totalDirs" -ForegroundColor $(if($missingDirs.Count -eq 0){"Green"}else{"Yellow"})
Write-Host "Files: $existingFiles/$totalFiles" -ForegroundColor $(if($missingFiles.Count -eq 0){"Green"}else{"Yellow"})
Write-Host ""

if ($missingDirs.Count -gt 0) {
    Write-Host "Missing Directories:" -ForegroundColor Red
    foreach ($dir in $missingDirs) {
        Write-Host "  - $dir" -ForegroundColor Red
    }
    Write-Host ""
}

if ($missingFiles.Count -gt 0) {
    Write-Host "Missing Files:" -ForegroundColor Red
    foreach ($file in $missingFiles) {
        Write-Host "  - $file" -ForegroundColor Red
    }
    Write-Host ""
}

if ($missingDirs.Count -eq 0 -and $missingFiles.Count -eq 0) {
    Write-Host "✓ Frontend structure is COMPLETE!" -ForegroundColor Green
    Write-Host ""
    Write-Host "To start the frontend:" -ForegroundColor Yellow
    Write-Host "  cd frontend" -ForegroundColor White
    Write-Host "  npm install" -ForegroundColor White
    Write-Host "  npm run dev" -ForegroundColor White
} else {
    Write-Host "⚠ Frontend structure needs fixes" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Run this to fix:" -ForegroundColor Yellow
    Write-Host "  Create missing directories and files manually" -ForegroundColor White
}

Write-Host ""

