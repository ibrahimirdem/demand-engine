// Demand Engine frontend (satır içi gömülür — harici istek yok)
(function () {
  'use strict'

  // 1) Kanal ölçümü: arka plana /api/hit ping'i (sunucu yoksa sessizce geçer)
  var page = location.pathname.replace(/\/$/, '') || '/'
  var qs = new URLSearchParams(location.search)
  var utm = qs.get('utm_source') || qs.get('source') || 'direct'
  try {
    fetch('/api/hit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: page, utm_source: utm, referrer: document.referrer }),
      keepalive: true,
    }).catch(function () {})
  } catch (e) {}

  // 2) Paylaş butonu: sayfanın kanal etiketli linkini panoya kopyalar
  var shareBtn = document.getElementById('shareBtn')
  if (shareBtn) {
    shareBtn.addEventListener('click', function () {
      var url = location.origin + location.pathname + '?utm_source=' + encodeURIComponent(utm)
      var done = function () {
        shareBtn.textContent = 'Link kopyalandı ✓'
        setTimeout(function () { shareBtn.textContent = 'Bağlantıyı kopyala' }, 1600)
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done).catch(function () { fallbackCopy(url); done() })
      } else { fallbackCopy(url); done() }
    })
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy') } catch (e) {}
    document.body.removeChild(ta)
  }

  // 3) Hub arama: sayfa dizini + arama kutusu varsa filtrele
  var searchBox = document.getElementById('searchBox')
  var indexEl = document.getElementById('pageIndex')
  if (searchBox && indexEl) {
    var pages = []
    try { pages = JSON.parse(indexEl.textContent) } catch (e) {}
    var listEl = document.getElementById('pageList')
    var render = function (filter) {
      var f = (filter || '').toLowerCase().trim()
      var html = ''
      pages.forEach(function (p) {
        if (f && (p.title + ' ' + p.summary + ' ' + (p.keywords || []).join(' ')).toLowerCase().indexOf(f) === -1) return
        html += '<div class="card"><a href="' + p.url + '">' + escapeHtml(p.title) + '</a>' +
          '<p style="color:var(--muted);font-size:.85rem;margin-top:6px">' + escapeHtml(p.summary) + '</p></div>'
      })
      if (listEl) listEl.innerHTML = html || '<p style="color:var(--muted)">Sonuç yok.</p>'
    }
    searchBox.addEventListener('input', function () { render(searchBox.value) })
    render('')
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  }
})()
