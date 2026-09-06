'use strict';

document.getElementById('year').textContent = new Date().getFullYear();

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.getElementById('navigation');
function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
  navigation.classList.remove('is-open');
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
});
navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.header')) closeMenu();
});
window.matchMedia('(min-width: 781px)').addEventListener('change', closeMenu);

document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    document.getElementById('f-service').value = link.dataset.service;
  });
});

function createQuoteMailto(form) {
  const values = new FormData(form);
  const value = (name) => String(values.get(name) || '').trim();
  const body = [
    'Pure Flow Grease Services — Quote Request', '',
    'Name: ' + value('name'), 'Business: ' + value('business'),
    'Phone: ' + value('phone'), 'Email: ' + value('email'),
    'Service address: ' + value('address'), 'Service: ' + value('service'), '',
    'Additional details:', value('message') || '(none)', '',
    'Sent via pureflowgrease.com'
  ].join('\n');
  return 'mailto:pureflowgreaseservices@yahoo.com?subject=' +
    encodeURIComponent('Quote request — ' + value('business')) + '&body=' + encodeURIComponent(body);
}

document.getElementById('contact-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  window.location.href = createQuoteMailto(form);
  document.getElementById('form-status').textContent =
    'Your request is ready in your email app. Please send it there to finish. If the app did not open, call or text 216-213-1299, or email pureflowgreaseservices@yahoo.com.';
});

function distanceMiles(lat, lon) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const dLat = radians(lat - 41.4993);
  const dLon = radians(lon + 81.6944);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(41.4993)) *
    Math.cos(radians(lat)) * Math.sin(dLon / 2) ** 2;
  return 3958.7613 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

// The address checker and contact form remain usable if the map library is unavailable.
let serviceMap;
let addressMarker;
if (typeof L !== 'undefined') {
  serviceMap = L.map('map', { scrollWheelZoom: false }).setView([41.4993, -81.6944], 9);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 18
  }).addTo(serviceMap);
  L.circle([41.4993, -81.6944], {
    radius: 35 * 1609.344, color: '#0077b8', weight: 2,
    fillColor: '#0077b8', fillOpacity: 0.1, dashArray: '5, 7'
  }).addTo(serviceMap);
  L.circleMarker([41.4993, -81.6944], {
    radius: 6, color: '#ffffff', weight: 3, fillColor: '#0077b8', fillOpacity: 1
  }).addTo(serviceMap).bindPopup('Pure Flow Grease Services service area · Cleveland, Ohio');
  document.querySelector('.map-fallback')?.remove();
}

document.getElementById('checker-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const input = document.getElementById('checker-address');
  const result = document.getElementById('checker-result');
  const button = document.getElementById('checker-btn');
  const address = input.value.trim();
  if (!address || button.disabled) return;
  button.disabled = true;
  result.textContent = 'Checking your address…';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const params = new URLSearchParams({
      q: address, format: 'json', limit: '1', countrycodes: 'us',
      viewbox: '-83.0,42.3,-80.3,40.5',
      email: 'pureflowgreaseservices@yahoo.com'
    });
    const response = await fetch('https://nominatim.openstreetmap.org/search?' + params, {
      signal: controller.signal, headers: { 'Accept-Language': 'en' }
    });
    if (!response.ok) throw new Error('Address lookup unavailable');
    const locations = await response.json();
    if (!Array.isArray(locations) || locations.length === 0) {
      result.textContent = 'We couldn’t find that address. Include the street, city, and state, or call 216-213-1299 to confirm.';
      return;
    }
    const lat = Number(locations[0].lat);
    const lon = Number(locations[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error('Invalid location');
    const distance = distanceMiles(lat, lon);
    const location = locations[0].display_name || address;
    result.textContent = distance <= 35
      ? 'Within our standard service area (' + distance.toFixed(1) + ' miles from Cleveland). Request a quote below to confirm scheduling. Matched address: ' + location
      : 'About ' + distance.toFixed(1) + ' miles from Cleveland, outside our standard 35-mile radius. Call 216-213-1299 to discuss availability. Matched address: ' + location;
    if (serviceMap) {
      if (addressMarker) serviceMap.removeLayer(addressMarker);
      addressMarker = L.circleMarker([lat, lon], {
        radius: 7, color: '#05263b', fillColor: '#36b5ed', fillOpacity: 1
      }).addTo(serviceMap);
      serviceMap.fitBounds([[41.4993, -81.6944], [lat, lon]], { padding: [35, 35], maxZoom: 12 });
    }
  } catch {
    result.textContent = 'Address lookup is unavailable right now. Please try again or call 216-213-1299 to confirm your service area.';
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
  }
});
