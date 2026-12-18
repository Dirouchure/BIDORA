# BIDORA Backend Setup Script
# PowerShell script to automate backend setup

Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "   BIDORA Backend Setup Script" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

# Check Node.js
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js is installed: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ Node.js is not installed!" -ForegroundColor Red
    Write-Host "  Please install Node.js from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check npm
Write-Host "Checking npm installation..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "✓ npm is installed: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ npm is not installed!" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Create .env file if it doesn't exist
if (-Not (Test-Path ".env")) {
    Write-Host "Creating .env file..." -ForegroundColor Yellow
    
    @"
# Server Configuration
PORT=5000
NODE_ENV=development

# Database Configuration (SQL Server)
DB_SERVER=localhost
DB_DATABASE=BIDORA
DB_USER=sa
DB_PASSWORD=YourStrongPassword123!
DB_PORT=1433
DB_ENCRYPT=true
DB_TRUST_SERVER_CERTIFICATE=true

# JWT Configuration
JWT_SECRET=bidora-super-secret-jwt-key-change-this-in-production-$(Get-Random)
JWT_EXPIRE=7d

# File Upload
MAX_FILE_SIZE=5242880
UPLOAD_PATH=./uploads

# CORS
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
"@ | Out-File -FilePath ".env" -Encoding UTF8
    
    Write-Host "✓ .env file created" -ForegroundColor Green
    Write-Host "  ⚠ IMPORTANT: Edit .env and update DB_PASSWORD with your SQL Server password!" -ForegroundColor Yellow
} else {
    Write-Host "✓ .env file already exists" -ForegroundColor Green
}

Write-Host ""

# Create uploads directory
if (-Not (Test-Path "uploads")) {
    Write-Host "Creating uploads directory..." -ForegroundColor Yellow
    New-Item -Path "uploads" -ItemType Directory -Force | Out-Null
    Write-Host "✓ Uploads directory created" -ForegroundColor Green
} else {
    Write-Host "✓ Uploads directory already exists" -ForegroundColor Green
}

Write-Host ""

# Install dependencies
Write-Host "Installing npm dependencies..." -ForegroundColor Yellow
Write-Host "This may take a few minutes..." -ForegroundColor Gray

try {
    npm install
    Write-Host "✓ Dependencies installed successfully" -ForegroundColor Green
} catch {
    Write-Host "✗ Failed to install dependencies" -ForegroundColor Red
    Write-Host "  Error: $_" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "   Setup Complete!" -ForegroundColor Green
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "1. Edit .env file and update DB_PASSWORD" -ForegroundColor White
Write-Host "2. Run database scripts in SQL Server Management Studio:" -ForegroundColor White
Write-Host "   - BIDORA_Database.sql" -ForegroundColor Gray
Write-Host "   - SeedData.sql" -ForegroundColor Gray
Write-Host "   - StoredProcedures.sql" -ForegroundColor Gray
Write-Host "   - Indexes.sql" -ForegroundColor Gray
Write-Host "   - Views.sql" -ForegroundColor Gray
Write-Host "3. Test database connection: node test-db.js" -ForegroundColor White
Write-Host "4. Start the server: npm run dev" -ForegroundColor White
Write-Host ""
Write-Host "For detailed instructions, see SETUP_GUIDE.md" -ForegroundColor Cyan
Write-Host ""
