param (
    [switch]$Restarted
)

$ErrorActionPreference = "Stop"

$DOMAIN = "api.sms-activate.ae"
$NEST_PORT = 8000
$CADDY_DIR = "C:\caddy"
$CADDY_EXE = "$CADDY_DIR\caddy.exe"
$CADDYFILE = "$CADDY_DIR\Caddyfile"
$HOSTS_FILE = "$env:SystemRoot\System32\drivers\etc\hosts"

function Command-Exists($cmd) {
    return Get-Command $cmd -ErrorAction SilentlyContinue
}

Write-Host "==============================="
Write-Host "Checking Node.js..."
Write-Host "==============================="

if (-not (Command-Exists "node")) {
    Write-Host "Node.js not found. Installing Node.js LTS..."
    winget install OpenJS.NodeJS.LTS --silent --accept-package-agreements --accept-source-agreements

    Write-Host "Restarting script after Node.js install..."
    powershell -ExecutionPolicy Bypass -File "$PSCommandPath" -Restarted
    exit
}

Write-Host "Node.js found:"
node -v
npm -v

# ===============================
# HOSTS
# ===============================
Write-Host "==============================="
Write-Host "Checking hosts file..."
Write-Host "==============================="

$hostsContent = Get-Content $HOSTS_FILE -ErrorAction Stop
if ($hostsContent -notmatch $DOMAIN) {
    Write-Host "Adding hosts entry for $DOMAIN"
    Add-Content $HOSTS_FILE "`n127.0.0.1 $DOMAIN"
} else {
    Write-Host "Hosts entry already exists"
}

# ===============================
# CADDY
# ===============================
Write-Host "==============================="
Write-Host "Checking Caddy..."
Write-Host "==============================="

if (-not (Test-Path $CADDY_EXE)) {
    Write-Host "Downloading Caddy..."
    New-Item -ItemType Directory -Force -Path $CADDY_DIR | Out-Null

    $zip = "$CADDY_DIR\caddy.zip"
    Invoke-WebRequest `
        -Uri "https://caddyserver.com/api/download?os=windows&arch=amd64" `
        -OutFile $zip

    Expand-Archive $zip $CADDY_DIR -Force
    Remove-Item $zip
}

# ===============================
# CADDYFILE HTTPS
# ===============================
Write-Host "Creating Caddyfile with HTTPS..."

@"
$DOMAIN {
    reverse_proxy 127.0.0.1:$NEST_PORT
    tls internal
}
"@ | Set-Content $CADDYFILE

# ===============================
# START CADDY
# ===============================
Write-Host "==============================="
Write-Host "Starting Caddy..."
Write-Host "==============================="

$running = Get-Process caddy -ErrorAction SilentlyContinue
if (-not $running) {
    Start-Process $CADDY_EXE -ArgumentList "run" -WorkingDirectory $CADDY_DIR
    Start-Sleep -Seconds 2
} else {
    Write-Host "Caddy already running"
}

# ===============================
# NPM INSTALL
# ===============================
Write-Host "==============================="
Write-Host "Installing dependencies..."
Write-Host "==============================="

npm install
if ($LASTEXITCODE -ne 0) {
    Write-Error "npm install failed"
    pause
    exit 1
}

# ===============================
# BUILD
# ===============================
Write-Host "==============================="
Write-Host "Building project..."
Write-Host "==============================="

npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Error "Build failed"
    pause
    exit 1
}

# ===============================
# START APP
# ===============================
Write-Host "==============================="
Write-Host "Starting production server..."
Write-Host "==============================="

npm run start:prod
