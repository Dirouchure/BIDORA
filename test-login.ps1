# Test Login Script for BIDORA
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "BIDORA Login Test" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

$baseUrl = "http://localhost:5000/api"

# Test 1: Health Check
Write-Host "1. Testing API Health..." -ForegroundColor Yellow
try {
    $health = Invoke-RestMethod -Uri "http://localhost:5000/" -Method Get
    Write-Host "✓ API is running" -ForegroundColor Green
    Write-Host "  Message: $($health.message)" -ForegroundColor Gray
} catch {
    Write-Host "✗ API is not responding!" -ForegroundColor Red
    Write-Host "  Make sure backend is running: cd backend; npm run dev" -ForegroundColor Yellow
    exit 1
}
Write-Host ""

# Test 2: Register a new user
Write-Host "2. Registering test user..." -ForegroundColor Yellow
$registerData = @{
    full_name = "Test User"
    email = "test@bidora.com"
    phone = "+251911223344"
    password = "test123"
    role = "buyer"
    language = "en"
} | ConvertTo-Json

try {
    $register = Invoke-RestMethod -Uri "$baseUrl/auth/register" -Method Post -Body $registerData -ContentType "application/json"
    Write-Host "✓ Registration successful!" -ForegroundColor Green
    Write-Host "  User ID: $($register.user_id)" -ForegroundColor Gray
} catch {
    if ($_.Exception.Response.StatusCode -eq 409) {
        Write-Host "⚠ User already exists (this is OK)" -ForegroundColor Yellow
    } else {
        Write-Host "✗ Registration failed: $($_.Exception.Message)" -ForegroundColor Red
    }
}
Write-Host ""

# Test 3: Login with the user
Write-Host "3. Testing login..." -ForegroundColor Yellow
$loginData = @{
    email = "test@bidora.com"
    password = "test123"
} | ConvertTo-Json

try {
    $login = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body $loginData -ContentType "application/json"
    Write-Host "✓ Login successful!" -ForegroundColor Green
    Write-Host "  User: $($login.data.user.fullName)" -ForegroundColor Gray
    Write-Host "  Email: $($login.data.user.email)" -ForegroundColor Gray
    Write-Host "  Role: $($login.data.user.role)" -ForegroundColor Gray
    Write-Host "  Token: $($login.data.token.Substring(0,50))..." -ForegroundColor Gray
    Write-Host ""
    Write-Host "✓✓✓ LOGIN IS WORKING! ✓✓✓" -ForegroundColor Green
} catch {
    Write-Host "✗ Login failed!" -ForegroundColor Red
    Write-Host "  Error: $($_.Exception.Message)" -ForegroundColor Red
    Write-Host ""
    Write-Host "Response from server:" -ForegroundColor Yellow
    $errorResponse = $_.ErrorDetails.Message | ConvertFrom-Json
    Write-Host "  $($errorResponse.error)" -ForegroundColor Red
}
Write-Host ""

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "Test Complete!" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "You can now login at: http://localhost:3000/login" -ForegroundColor Green
Write-Host "Email: test@bidora.com" -ForegroundColor Green
Write-Host "Password: test123" -ForegroundColor Green
