param(
  [int]$Port = 8766,
  [string]$Root = (Get-Location).Path
)

$root = (Resolve-Path $Root).Path
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
$listener.Start()
Write-Output "Serving $root at http://127.0.0.1:$Port/"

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
  '.woff' = 'font/woff'
  '.woff2'= 'font/woff2'
  '.md'   = 'text/markdown; charset=utf-8'
  '.txt'  = 'text/plain; charset=utf-8'
}

while ($true) {
  $client = $null
  try {
    $client = $listener.AcceptTcpClient()
    $stream = $client.GetStream()
    $buf = New-Object byte[] 8192
    $mem = New-Object System.IO.MemoryStream
    $stream.ReadTimeout = 3000
    while ($true) {
      $n = $stream.Read($buf, 0, $buf.Length)
      if ($n -le 0) { break }
      $mem.Write($buf, 0, $n)
      $soFar = [Text.Encoding]::ASCII.GetString($mem.ToArray())
      if ($soFar -match "`r`n`r`n") { break }
      if ($mem.Length -gt 65536) { break }
    }
    $reqText = [Text.Encoding]::ASCII.GetString($mem.ToArray())
    $requestLine = ($reqText -split "`r`n")[0]
    if (-not $requestLine) { continue }
    $parts = $requestLine.Split(' ')
    $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { '/' }
    $pathOnly = ($rawPath.Split('?')[0])
    $rel = [Uri]::UnescapeDataString($pathOnly.TrimStart('/').Replace('/', '\'))
    if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html' }
    $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))
    $status = '200 OK'
    $ctype = 'text/plain; charset=utf-8'
    if (-not $full.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
      $status = '403 Forbidden'
      $body = [Text.Encoding]::UTF8.GetBytes('Forbidden')
    } elseif (-not (Test-Path -LiteralPath $full -PathType Leaf)) {
      $status = '404 Not Found'
      $body = [Text.Encoding]::UTF8.GetBytes('Not Found')
    } else {
      $ext = [IO.Path]::GetExtension($full).ToLowerInvariant()
      if ($mime.ContainsKey($ext)) { $ctype = $mime[$ext] } else { $ctype = 'application/octet-stream' }
      $body = [IO.File]::ReadAllBytes($full)
    }
    $header = "HTTP/1.1 $status`r`nContent-Type: $ctype`r`nContent-Length: $($body.Length)`r`nConnection: close`r`nAccess-Control-Allow-Origin: *`r`n`r`n"
    $hb = [Text.Encoding]::ASCII.GetBytes($header)
    $stream.Write($hb, 0, $hb.Length)
    $stream.Write($body, 0, $body.Length)
    $stream.Flush()
  } catch {
    # ignore per-request errors; keep serving
  } finally {
    if ($client) { try { $client.Close() } catch {} }
  }
}
