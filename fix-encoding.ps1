$ErrorActionPreference = 'Stop'
$f = Join-Path $PSScriptRoot 'build.mjs'
$enc = [System.Text.UTF8Encoding]::new($false)
$c = [System.IO.File]::ReadAllText($f, $enc)

$pairs = @(
  @(([char]0x00E2 + [char]0x0080 + [char]0x0094), [char]0x2014),
  @(([char]0x00E2 + [char]0x0080 + [char]0x00A0), [char]0x2026),
  @(([char]0x00E2 + [char]0x0086 + [char]0x0092), [char]0x2192),
  @(([char]0x00E2 + [char]0x0086 + [char]0x0097), [char]0x2197),
  @(([char]0x00C3 + [char]0x00A7), [char]0x00E7),
  @(([char]0x00C3 + [char]0x00B6), [char]0x00F6),
  @(([char]0x00C3 + [char]0x00BC), [char]0x00FC),
  @(([char]0x00C3 + [char]0x0087), [char]0x00C7),
  @(([char]0x00C4 + [char]0x00B1), [char]0x0131),
  @(([char]0x00C5 + [char]0x009F), [char]0x015F),
  @(([char]0x00C4 + [char]0x009F), [char]0x011F),
  @(([char]0x00C2 + [char]0x00B7), [char]0x00B7)
)

foreach ($p in $pairs) {
  $c = $c.Replace($p[0], $p[1])
}
[System.IO.File]::WriteAllText($f, $c, $enc)

$checks = @(
  @('bilgilendirme', ([char]0x0062 + [char]0x0069 + [char]0x006C + [char]0x0067 + [char]0x0069 + [char]0x006C + [char]0x0065 + [char]0x006E + [char]0x0064 + [char]0x0069 + [char]0x0072 + [char]0x006D + [char]0x0065)),
  @('dogrulama', ([char]0x0064 + [char]0x006F + [char]0x011F + [char]0x0072 + [char]0x0075 + [char]0x006C + [char]0x0061 + [char]0x006D + [char]0x0061)),
  @('baglanti', ([char]0x0042 + [char]0x0061 + [char]0x011F + [char]0x006C + [char]0x0061 + [char]0x006E + [char]0x0074 + [char]0x0131 + [char]0x0079 + [char]0x0131)),
  @('bulunamadi', ([char]0x0042 + [char]0x0075 + [char]0x006C + [char]0x0075 + [char]0x006E + [char]0x0061 + [char]0x006D + [char]0x0061 + [char]0x0064 + [char]0x0131)),
  @('rehber', ([char]0x0072 + [char]0x0065 + [char]0x0068 + [char]0x0062 + [char]0x0065 + [char]0x0072))
)
foreach ($chk in $checks) {
  if (-not $c.Contains($chk[1])) { Write-Output ("EKSIK: " + $chk[0]) }
}
Write-Output 'tamamlandi'
