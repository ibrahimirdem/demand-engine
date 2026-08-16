# Tunnel gözetmeni: localhost.run koptukça 5 sn bekleyip yeniden bağlar.
# Her yeniden bağlanışta yeni bir URL üretilir (ücretsiz katmanın doğası).
# Çıktı akışında her turda güncel URL görünür.
while ($true) {
  ssh -o StrictHostKeyChecking=no -o ServerAliveInterval=30 -o ConnectTimeout=20 -R 80:localhost:8787 nokey@localhost.run
  Start-Sleep -Seconds 5
}
