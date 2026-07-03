/* ============================================================
   WASH STATION – App Script
   ディズニーアプリ風カスタムマーカー対応
   ============================================================ */

// ── サンプル拠点データ（実データ / API連携に差し替え可） ─────────
const STATIONS = [
  {
    id: 1,
    name: '那覇 田原店',
    address: '沖縄県那覇市田原1-17-9',
    lat: 26.199964423477887,
    lng: 127.66794600279822,
    status: 'empty',
    waitMinutes: 0,
    prices: { water: 300, shampoo: 500, coating: 800 },
    supports: { regular: true, large: true },
    image: 'images/station-1.jpg',
  },
  {
    id: 2,
    name: '豊見城 与根店',
    address: '沖縄県豊見城市与根',
    lat: 26.173079145057198,
    lng: 127.65788852173088,
    status: 'moderate',
    waitMinutes: 10,
    prices: { water: 300, shampoo: 500, coating: 900 },
    supports: { regular: true, large: false },
    image: 'images/station-2.jpg',
  },
  {
    id: 3,
    name: '恩納村 恩納村店',
    address: '沖縄県豊見城市豊崎1-100',
    lat: 26.478304874198727,
    lng: 127.83822338257957,
    status: 'busy',
    waitMinutes: 25,
    prices: { water: 300, shampoo: 500, coating: 800 },
    supports: { regular: true, large: true },
    image: 'images/station-3.jpg',
  },
];

// ── ステータス設定 ──────────────────────────
const STATUS_CONFIG = {
  empty: {
    label: '空いています',
    color: '#16a34a',
    bgLight: '#dcfce7',
    gradient: 'linear-gradient(135deg, #22c55e, #16a34a)',
  },
  moderate: {
    label: 'やや混雑',
    color: '#d97706',
    bgLight: '#fef9c3',
    gradient: 'linear-gradient(135deg, #facc15, #d97706)',
  },
  busy: {
    label: '混雑中',
    color: '#dc2626',
    bgLight: '#fee2e2',
    gradient: 'linear-gradient(135deg, #f87171, #dc2626)',
  },
};

// ── 対応車種バッジ生成 ──────────────────────────
function supportsHTML(supports, prefix) {
  const check = `<span class="${prefix}__supports-icon ${prefix}__supports-icon--ok">&#10003;</span>`;
  const cross = `<span class="${prefix}__supports-icon ${prefix}__supports-icon--no">&#10005;</span>`;
  return `
    <div class="${prefix}__supports">
      <span class="${prefix}__supports-item">${supports.regular ? check : cross} 普通車</span>
      <span class="${prefix}__supports-item">${supports.large ? check : cross} 大型車</span>
    </div>`;
}

// ── カスタムマーカーのHTML生成（ディズニーアプリ風） ──────────
function createMarkerHTML(station) {
  const config = STATUS_CONFIG[station.status];
  const waitText = station.waitMinutes === 0 ? '0' : station.waitMinutes;

  return `
    <div class="custom-marker" data-station-id="${station.id}">
      <div class="custom-marker__bubble" style="background: ${config.gradient};">
        <div class="custom-marker__wait">
          <span class="custom-marker__minutes">${waitText}</span>
          <span class="custom-marker__unit">分</span>
        </div>
        <div class="custom-marker__pulse" style="background: ${config.color};"></div>
      </div>
      <div class="custom-marker__tail" style="border-top-color: ${config.color};"></div>
      <div class="custom-marker__label">${station.name}</div>
    </div>
  `;
}

// ── ステータスHTML（フォールバック / InfoWindow用） ─────────
function statusHTML(status, waitMinutes, prefix) {
  const s = STATUS_CONFIG[status];
  const waitText = waitMinutes > 0 ? `（待ち約${waitMinutes}分）` : '';
  return `
    <div class="${prefix}__status ${prefix}__status--${status}" style="background:${s.bgLight};color:${s.color};">
      <span class="${prefix === 'iw' ? 'iw__dot' : 'station-card__status-dot'}" style="background:${s.color};"></span>
      ${s.label}${waitText}
    </div>`;
}

// ── Google Maps 初期化 ─────────────────────────
function initMap() {
  const mapEl = document.getElementById('gmap');
  if (!mapEl) return;

  const map = new google.maps.Map(mapEl, {
    center: { lat: 26.28, lng: 127.72 },
    zoom: 11,
    mapId: 'WASH_STATION_MAP',
    disableDefaultUI: false,
    zoomControl: true,
    streetViewControl: false,
    mapTypeControl: false,
    fullscreenControl: false,
    styles: [
      { featureType: 'poi', stylers: [{ visibility: 'off' }] },
      { featureType: 'transit', stylers: [{ visibility: 'off' }] },
      {
        featureType: 'water',
        stylers: [{ color: '#c9e8fc' }],
      },
      {
        featureType: 'landscape',
        stylers: [{ color: '#f0f4f0' }],
      },
    ],
  });

  const infoWindow = new google.maps.InfoWindow();

  // AdvancedMarkerElement が使える場合はカスタムHTMLマーカー
  if (google.maps.marker && google.maps.marker.AdvancedMarkerElement) {
    STATIONS.forEach((st) => {
      const markerDiv = document.createElement('div');
      markerDiv.innerHTML = createMarkerHTML(st);

      const marker = new google.maps.marker.AdvancedMarkerElement({
        position: { lat: st.lat, lng: st.lng },
        map,
        content: markerDiv.firstElementChild,
        title: st.name,
      });

      marker.addListener('click', () => {
        infoWindow.setContent(buildInfoWindowHTML(st));
        infoWindow.open({ map, anchor: marker });
      });
    });
  } else {
    // フォールバック: SVGマーカー
    STATIONS.forEach((st) => {
      const config = STATUS_CONFIG[st.status];
      const waitText = st.waitMinutes === 0 ? '0分' : st.waitMinutes + '分';
      const svgIcon = createSVGMarker(waitText, config.color);

      const marker = new google.maps.Marker({
        position: { lat: st.lat, lng: st.lng },
        map,
        title: st.name,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svgIcon),
          scaledSize: new google.maps.Size(56, 68),
          anchor: new google.maps.Point(28, 68),
        },
      });

      marker.addListener('click', () => {
        infoWindow.setContent(buildInfoWindowHTML(st));
        infoWindow.open(map, marker);
      });
    });
  }
}

// ── SVGマーカー生成（AdvancedMarker非対応時のフォールバック） ──
function createSVGMarker(text, color) {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="56" height="68" viewBox="0 0 56 68">
      <defs>
        <filter id="s" x="-20%" y="-10%" width="140%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-opacity="0.25"/>
        </filter>
      </defs>
      <path d="M28 64 L18 46 A24 24 0 1 1 38 46 Z" fill="${color}" filter="url(#s)"/>
      <circle cx="28" cy="24" r="18" fill="white" opacity="0.2"/>
      <text x="28" y="22" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="16" fill="white">${text.replace('分', '')}</text>
      <text x="28" y="35" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="10" fill="white" opacity="0.9">分</text>
    </svg>`;
}

// ── InfoWindow（ポップアップ）内容 ─────────────────
function buildInfoWindowHTML(st) {
  const config = STATUS_CONFIG[st.status];
  return `
    <div class="iw">
      <div class="iw__image-wrap">
        <img class="iw__image" src="${st.image}" alt="${st.name}"
             onerror="this.parentElement.classList.add('iw__image-wrap--fallback');this.style.display='none';">
        <div class="iw__image-badge" style="background: ${config.gradient};">
          <span style="font-size:1.4rem;font-weight:900;">${st.waitMinutes}</span>
          <span style="font-size:.65rem;">分待ち</span>
        </div>
      </div>
      <div class="iw__body">
      <div class="iw__name">${st.name}</div>
      <div class="iw__address">${st.address}</div>
      ${statusHTML(st.status, st.waitMinutes, 'iw')}
      ${supportsHTML(st.supports, 'iw')}
      <table class="iw__table">
        <tr><th>水洗い洗車</th><td>${st.prices.water.toLocaleString()}円〜</td></tr>
        <tr><th>シャンプー洗車</th><td>${st.prices.shampoo.toLocaleString()}円〜</td></tr>
        <tr><th>撥水コート洗車</th><td>${st.prices.coating.toLocaleString()}円〜</td></tr>
      </table>
      </div>
    </div>`;
}

// ── APIキーが無い場合のフォールバック ─────────────────
function handleMapError() {
  const mapEl = document.getElementById('gmap');
  const fallback = document.getElementById('map-fallback');
  if (mapEl) mapEl.style.display = 'none';
  if (fallback) {
    fallback.style.display = 'block';
    renderStationCards();
  }
}

function renderStationCards() {
  const wrap = document.getElementById('station-cards');
  if (!wrap) return;

  wrap.innerHTML = STATIONS.map((st) => {
    const config = STATUS_CONFIG[st.status];
    return `
    <div class="station-card">
      <div class="station-card__image-wrap">
        <img class="station-card__image" src="${st.image}" alt="${st.name}"
             onerror="this.parentElement.classList.add('station-card__image-wrap--fallback');this.style.display='none';">
      </div>
      <div class="station-card__header">
        <div class="station-card__name">${st.name}</div>
        <div class="station-card__wait-bubble" style="background: ${config.gradient};">
          <span class="station-card__wait-num">${st.waitMinutes}</span>
          <span class="station-card__wait-unit">分</span>
        </div>
      </div>
      <div class="station-card__address">${st.address}</div>
      ${statusHTML(st.status, st.waitMinutes, 'station-card')}
      ${supportsHTML(st.supports, 'station-card')}
      <dl class="station-card__prices">
        <dt>水洗い洗車</dt><dd>${st.prices.water.toLocaleString()}円〜</dd>
        <dt>シャンプー洗車</dt><dd>${st.prices.shampoo.toLocaleString()}円〜</dd>
        <dt>撥水コート洗車</dt><dd>${st.prices.coating.toLocaleString()}円〜</dd>
      </dl>
    </div>`;
  }).join('');
}

// ── スクロールアニメーション ──────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const targets = document.querySelectorAll(
    '.merit__card, .flow__step, .price__card, .section__title, .cta__title'
  );
  targets.forEach((el) => el.classList.add('fade-up'));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  targets.forEach((el) => observer.observe(el));

  // APIキー未設定時の即時フォールバック
  setTimeout(() => {
    if (typeof google === 'undefined' || typeof google.maps === 'undefined') {
      handleMapError();
    }
  }, 3000);
});
