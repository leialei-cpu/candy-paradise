# Simple static file server via TcpListener (no HttpListener / URL ACL)
# Prefer port 5500; falls back to 34567 if 5500 is unavailable.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path $PSScriptRoot).Path
# Optional: .\ _serve.ps1 34567
$preferred = if ($args.Count -ge 1) { @([int]$args[0]) } else { @(5500, 34567, 5173, 18080) }

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.gif'  = 'image/gif'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
  '.md'   = 'text/markdown; charset=utf-8'
  '.txt'  = 'text/plain; charset=utf-8'
}

function Read-HttpLine([System.Net.Sockets.NetworkStream]$stream) {
  $sb = New-Object System.Text.StringBuilder
  while ($true) {
    $b = $stream.ReadByte()
    if ($b -lt 0) { break }
    if ($b -eq 10) { break } # LF
    if ($b -ne 13) { [void]$sb.Append([char]$b) }
  }
  return $sb.ToString()
}

$listener = $null
$port = $null
foreach ($p in $preferred) {
  try {
    $try = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $p)
    $try.Start()
    $listener = $try
    $port = $p
    break
  } catch {
    Write-Output "PORT_BUSY_OR_FORBIDDEN $p :: $($_.Exception.Message)"
  }
}

if (-not $listener) {
  Write-Output 'TCP_SERVER_FAILED no usable port'
  exit 1
}

$url = "http://127.0.0.1:$port/"
Write-Output "TCP_SERVER_READY $url root=$root"
Write-Host "Serving static files. Keep this window open. Ctrl+C to stop." -ForegroundColor Green
[Console]::Out.Flush()

# Clean shutdown on Ctrl+C so the port is released immediately.
$null = Register-EngineEvent -SourceIdentifier ConsoleBreak -Action {
  try { if ($listener) { $listener.Stop() } } catch {}
} -SupportEvent
try {
  [Console]::TreatControlCAsInput = $false
} catch {}

while ($true) {
  $client = $null
  try {
    if (-not $listener.Pending()) {
      Start-Sleep -Milliseconds 50
      continue
    }
    $client = $listener.AcceptTcpClient()
    $stream = $client.GetStream()
    $stream.ReadTimeout = 8000
    $stream.WriteTimeout = 8000

    $reqLine = Read-HttpLine $stream
    while ($true) {
      $h = Read-HttpLine $stream
      if ([string]::IsNullOrEmpty($h)) { break }
    }

    $method = 'GET'
    $target = '/'
    if ($reqLine -match '^(\S+)\s+(\S+)') {
      $method = $Matches[1]
      $target = $Matches[2]
    }

    $pathOnly = ($target -split '\?', 2)[0]
    $rel = [Uri]::UnescapeDataString($pathOnly.TrimStart('/').Replace('/', '\'))
    if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html' }

    $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))
    $status = '200 OK'
    $ctype = 'text/plain; charset=utf-8'
    $body = [byte[]]@()

    if (-not $full.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
      $status = '403 Forbidden'
      $body = [Text.Encoding]::UTF8.GetBytes('Forbidden')
    } elseif (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
      $status = '404 Not Found'
      $body = [Text.Encoding]::UTF8.GetBytes('Not Found')
      $ctype = 'text/plain; charset=utf-8'
    } else {
      $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
      if ($mime.ContainsKey($ext)) { $ctype = $mime[$ext] } else { $ctype = 'application/octet-stream' }
      $body = [System.IO.File]::ReadAllBytes($full)
    }

    $header = "HTTP/1.1 $status`r`nContent-Type: $ctype`r`nContent-Length: $($body.Length)`r`nConnection: close`r`nCache-Control: no-cache`r`nAccess-Control-Allow-Origin: *`r`n`r`n"
    $hb = [Text.Encoding]::ASCII.GetBytes($header)
    $stream.Write($hb, 0, $hb.Length)
    if ($method -ne 'HEAD' -and $body.Length -gt 0) {
      $stream.Write($body, 0, $body.Length)
    }
    $stream.Flush()
  } catch {
    # ignore per-request errors; keep serving
  } finally {
    if ($client) { try { $client.Close() } catch {} }
  }
}
