param(
  [Parameter(Mandatory = $true)][string]$EntryUrl,
  [Parameter(Mandatory = $true)][string]$OutputDirectory
)
$ErrorActionPreference = 'Stop'
$entry = [Uri]$EntryUrl
if ($entry.Scheme -ne 'https' -or $entry.Host -notin @('winrobot-pub-a-cos.yingdao.com','winrobot-pub-a-oss.yingdao.com') -or $entry.AbsolutePath -notmatch '/xybot-front-(?:console|flow|chatbot|micro-[\w-]+)/(?:online|dev|prod)/[^/]+/(?:assets/[^/]+\.js|index\.html)$') {
  throw 'EntryUrl must be a public Yingdao console JavaScript asset'
}
New-Item -ItemType Directory -Path $OutputDirectory -Force | Out-Null
$outputPath = (Resolve-Path -LiteralPath $OutputDirectory).Path
if ($entry.AbsolutePath.EndsWith('.html')) {
  $html = (Invoke-WebRequest -Uri $entry.AbsoluteUri).Content
  $moduleScript = [regex]::Match($html, '<script[^>]*\bsrc=["'']([^"'']+\.js)["'']')
  if (-not $moduleScript.Success) { throw 'No entry JavaScript found in micro-app HTML' }
  $entry = [Uri]::new($entry, $moduleScript.Groups[1].Value)
}
$assetBase = [Uri]::new($entry, './')
$queue = [Collections.Generic.Queue[Uri]]::new()
$seen = [Collections.Generic.HashSet[string]]::new()
$files = [Collections.Generic.List[object]]::new()
$webpackNames = @{}
$queue.Enqueue($entry)
while ($queue.Count -gt 0) {
  $url = $queue.Dequeue()
  if (-not $seen.Add($url.AbsoluteUri)) { continue }
  if ($seen.Count -gt 150) { throw 'Unexpected asset graph larger than 150 scripts' }
  $fileName = [IO.Path]::GetFileName($url.AbsolutePath)
  $target = Join-Path $outputPath $fileName
  if (-not (Test-Path -LiteralPath $target)) {
    Invoke-WebRequest -Uri $url.AbsoluteUri -OutFile $target
  }
  $source = [IO.File]::ReadAllText($target)
  if ($source.TrimStart().StartsWith('<')) { throw "Non-JavaScript asset: $fileName" }
  $files.Add(@{file = $fileName; url = $url.AbsoluteUri; sha256 = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLower(); bytes = (Get-Item -LiteralPath $target).Length})
  if ($source.Contains('__webpack_require__.u=')) {
    $loader = [regex]::Match($source, '__webpack_require__\.u=function.{0,10000}?\.async\.js')
    foreach ($mapping in [regex]::Matches($loader.Value, '(\d+):"([\w_-]+)"')) {
      $webpackNames[$mapping.Groups[1].Value] = $mapping.Groups[2].Value
    }
  }
  if ($webpackNames.Count -gt 0) {
    foreach ($chunk in [regex]::Matches($source, '\.e\((\d+)\)')) {
      $chunkId = $chunk.Groups[1].Value
      $chunkName = if ($webpackNames.ContainsKey($chunkId)) { $webpackNames[$chunkId] } else { $chunkId }
      $next = [Uri]::new($assetBase, "$chunkName.async.js")
      if (-not $seen.Contains($next.AbsoluteUri)) { $queue.Enqueue($next) }
    }
    foreach ($chunkName in $webpackNames.Values) {
      $next = [Uri]::new($assetBase, "$chunkName.async.js")
      if (-not $seen.Contains($next.AbsoluteUri)) { $queue.Enqueue($next) }
    }
  }
  foreach ($match in [regex]::Matches($source, '["''](?:\./)?((?:assets/)?[\w.-]+\.js)["'']')) {
    $name = $match.Groups[1].Value -replace '^assets/', ''
    if ($name -notmatch '-[A-Za-z0-9_-]{8}\.js$') { continue }
    $next = [Uri]::new($assetBase, $name)
    if (-not $seen.Contains($next.AbsoluteUri)) { $queue.Enqueue($next) }
  }
}
@{entryUrl = $entry.AbsoluteUri; capturedAt = [DateTimeOffset]::UtcNow.ToString('o'); files = @($files)} |
  ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $outputPath 'manifest.json') -Encoding utf8
Write-Output "Captured $($files.Count) static JavaScript assets in $outputPath"
