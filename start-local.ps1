param(
  [switch]$SkipMinio,
  [switch]$NoBrowser,
  [string]$PostgresServiceName
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$backend = Join-Path $root "backend"
$backendEnv = Join-Path $backend ".env"
$minioEnv = Join-Path $root ".env.minio"

function Test-LocalPort {
  param(
    [string]$ComputerName = "127.0.0.1",
    [int]$Port
  )

  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $connection = $client.BeginConnect($ComputerName, $Port, $null, $null)
    if (-not $connection.AsyncWaitHandle.WaitOne(700, $false)) {
      return $false
    }
    $client.EndConnect($connection)
    return $true
  }
  catch {
    return $false
  }
  finally {
    $client.Close()
  }
}

function Test-HttpEndpoint {
  param([string]$Url)

  $curl = Get-Command "curl.exe" -ErrorAction SilentlyContinue
  if (-not $curl) { return $false }

  $status = & $curl.Source --noproxy "*" --silent --output NUL --max-time 3 --write-out "%{http_code}" $Url 2>$null
  return ($LASTEXITCODE -eq 0 -and "$status" -match "^2\d\d$")
}

function Start-DevTerminal {
  param(
    [string]$Title,
    [string]$WorkingDirectory,
    [string]$Command
  )

  $script = "`$Host.UI.RawUI.WindowTitle = '$Title'; Set-Location -LiteralPath '$WorkingDirectory'; $Command"
  $encodedCommand = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($script))
  Start-Process -FilePath (Join-Path $PSHOME "powershell.exe") `
    -ArgumentList @("-NoExit", "-EncodedCommand", $encodedCommand) | Out-Null
  Write-Host "Terminal ouvert : $Title"
}

if (-not (Test-Path $backendEnv)) {
  throw "Fichier backend\.env manquant. Copiez backend\.env.example vers backend\.env, puis configurez PostgreSQL et les secrets locaux."
}

$databaseLine = Get-Content $backendEnv | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
if (-not $databaseLine -or $databaseLine -notmatch '^\s*DATABASE_URL\s*=\s*(.+?)\s*$') {
  throw "DATABASE_URL est absent de backend\.env."
}

$databaseUrl = $Matches[1].Trim().Trim('"').Trim("'")
try {
  $database = [Uri]::new($databaseUrl)
}
catch {
  throw "DATABASE_URL dans backend\.env n'est pas une URL valide."
}

if ($database.Scheme -notin @("postgres", "postgresql")) {
  throw "DATABASE_URL doit utiliser PostgreSQL."
}
$databaseHost = $database.DnsSafeHost.Trim("[", "]").ToLowerInvariant()
$parsedDatabaseAddress = $null
$isLoopbackDatabase = $databaseHost -eq "localhost"
if ([System.Net.IPAddress]::TryParse($databaseHost, [ref]$parsedDatabaseAddress)) {
  $isLoopbackDatabase = [System.Net.IPAddress]::IsLoopback($parsedDatabaseAddress)
}
if (-not $isLoopbackDatabase) {
  throw "Sécurité : ce script n'applique les migrations qu'à PostgreSQL local (localhost/127.0.0.1/::1)."
}

$databasePort = if ($database.IsDefaultPort) { 5432 } else { $database.Port }
if (-not (Test-LocalPort -Port $databasePort)) {
  $service = $null
  if ($PostgresServiceName) {
    $service = Get-Service -Name $PostgresServiceName -ErrorAction SilentlyContinue
  }
  else {
    $service = Get-Service -Name "postgresql*" -ErrorAction SilentlyContinue |
      Where-Object { $_.Status -ne "Running" } |
      Select-Object -First 1
  }

  if ($service) {
    Write-Host "Démarrage du service PostgreSQL local : $($service.Name)"
    try {
      Start-Service -Name $service.Name
    }
    catch {
      Write-Warning "Impossible de démarrer PostgreSQL automatiquement. Ouvrez PowerShell en administrateur ou démarrez le service manuellement."
    }
  }

  $ready = $false
  for ($attempt = 0; $attempt -lt 20; $attempt++) {
    if (Test-LocalPort -Port $databasePort) {
      $ready = $true
      break
    }
    Start-Sleep -Seconds 1
  }
  if (-not $ready) {
    throw "PostgreSQL local ne répond pas sur le port $databasePort. Démarrez votre service PostgreSQL Windows, puis relancez ce script."
  }
}

if (-not (Test-Path (Join-Path $root "node_modules"))) {
  throw "Dépendances du site manquantes. Lancez 'npm install' à la racine avant ce script."
}
if (-not (Test-Path (Join-Path $backend "node_modules"))) {
  throw "Dépendances de l'API manquantes. Lancez 'npm install' dans backend avant ce script."
}
if (-not (Test-Path (Join-Path $root "frontend\node_modules"))) {
  throw "Dépendances de la boutique manquantes. Lancez 'npm install' dans frontend avant ce script."
}

if (-not (Test-LocalPort -Port 9000) -and -not $SkipMinio) {
  if ((Test-Path $minioEnv) -and (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Démarrage de MinIO via Docker (PostgreSQL reste local)..."
    Push-Location $root
    try {
      & docker compose up -d minio
      if ($LASTEXITCODE -ne 0) {
        Write-Warning "MinIO n'a pas démarré. L'API et les sites vont quand même être lancés, mais l'upload d'images sera indisponible."
      }
    }
    finally {
      Pop-Location
    }
  }
  else {
    Write-Warning "MinIO non démarré : Docker ou .env.minio manque. L'upload d'images sera indisponible. PostgreSQL n'est pas lancé dans Docker."
  }
}

if (-not (Test-LocalPort -Port 3000)) {
  Write-Host "Application des migrations sur PostgreSQL local..."
  Push-Location $backend
  try {
    & npm exec prisma -- migrate deploy
    if ($LASTEXITCODE -ne 0) {
      throw "Échec de 'prisma migrate deploy'. Vérifiez DATABASE_URL et PostgreSQL."
    }
    & npm exec prisma -- generate
    if ($LASTEXITCODE -ne 0) {
      throw "Échec de la génération du client Prisma."
    }
  }
  finally {
    Pop-Location
  }

  Start-DevTerminal -Title "QUOREICH API - 3000" -WorkingDirectory $backend -Command "npm run start:dev"
}
else {
  Write-Host "API déjà active sur le port 3000 : aucune seconde instance lancée."
}

if (-not (Test-LocalPort -Port 5173)) {
  Start-DevTerminal -Title "QUOREICH Site et Admin - 5173" -WorkingDirectory $root `
    -Command "npm run dev -- --host 127.0.0.1 --port 5173"
}
else {
  Write-Host "Site/admin déjà actif sur le port 5173 : aucune seconde instance lancée."
}

$storefrontPort = 5174
if (Test-LocalPort -Port $storefrontPort) {
  if (Test-HttpEndpoint -Url "http://127.0.0.1:$storefrontPort/") {
    Write-Host "Boutique déjà active et opérationnelle sur le port $storefrontPort."
  }
  else {
    Write-Warning "Le port $storefrontPort est occupé, mais ne sert pas la boutique."
    while ((Test-LocalPort -Port $storefrontPort) -and $storefrontPort -lt 5180) {
      $storefrontPort++
    }
    if ($storefrontPort -ge 5180) {
      throw "Aucun port libre trouvé pour la boutique entre 5174 et 5179."
    }
  }
}

if (-not (Test-LocalPort -Port $storefrontPort)) {
  Start-DevTerminal -Title "QUOREICH Boutique - $storefrontPort" -WorkingDirectory $root `
    -Command "npm --prefix frontend run dev -- --host 127.0.0.1 --port $storefrontPort"
  Write-Host "La boutique démarre sur le port $storefrontPort."
}
elseif (-not (Test-HttpEndpoint -Url "http://127.0.0.1:$storefrontPort/")) {
  throw "Impossible de trouver un port libre pour la boutique entre 5174 et 5179."
}

if (-not $NoBrowser) {
  Start-Sleep -Seconds 3
  Start-Process "http://127.0.0.1:5173"
  Start-Process "http://127.0.0.1:5173/admin"
  Start-Process "http://127.0.0.1:$storefrontPort"
}

Write-Host ""
Write-Host "Démarrage demandé."
Write-Host "Site et administration : http://127.0.0.1:5173  (admin : /admin)"
Write-Host "Boutique :               http://127.0.0.1:$storefrontPort"
Write-Host "API / Swagger :           http://127.0.0.1:3000/api/v1/docs"
Write-Host "Pour arrêter les serveurs, faites Ctrl+C dans leurs terminaux."
