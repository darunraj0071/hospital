// Specific Hospital Details Page Logic
// v6.0 — Direct Google Maps integration, simplified without interactive maps

document.addEventListener("DOMContentLoaded", () => {
  feather.replace();
  loadHospitalDetails();
  setupEventListeners();
});

// ── Global state ──────────────────────────────────────────────────
let _hospital = null;          // current hospital object

// ── Main loader ───────────────────────────────────────────────────
function loadHospitalDetails() {
  const urlParams = new URLSearchParams(window.location.search);
  const hospId = urlParams.get('id');

  if (!hospId) { showError("No medical center ID provided."); return; }

  const hospital = hospitalsDb.find(h => h.id === hospId);
  if (!hospital) { showError("Medical center not found in database."); return; }

  _hospital = hospital;

  // Dynamic page title
  document.title = `${hospital.name} - hospital.livechennai.com`;

  // Header
  document.getElementById("hospitalName").textContent = hospital.name;
  document.getElementById("hospitalArea").textContent = `Zone: ${hospital.zone} • Ward: ${hospital.ward}`;

  // Image
  const imgContainer = document.getElementById("hospitalImageContainer");
  if (imgContainer) {
    if (hospital.image) {
      imgContainer.innerHTML = `<img src="${hospital.image}" alt="${hospital.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-light);">`;
    } else {
      imgContainer.innerHTML = `<div style="width: 100%; height: 100%; background: var(--bg-body); border-radius: var(--radius-sm); border: 1px dashed var(--border-light); display: flex; align-items: center; justify-content: center; color: var(--text-muted);"><i data-feather="image" style="width: 48px; height: 48px;"></i></div>`;
    }
  }

  // Badges
  const badgesContainer = document.getElementById("badgesContainer");
  if (badgesContainer) {
    badgesContainer.innerHTML = `<span class="details-badge">Ward Code: ${hospital.ward}</span>`;

    if (hospital.is247) {
      badgesContainer.innerHTML += `<span class="details-badge" style="background:rgba(16,185,129,.08);border-color:rgba(16,185,129,.2);color:#16a34a;font-weight:600;">24/7 Open</span>`;
    } else {
      badgesContainer.innerHTML += `<span class="details-badge" style="background:rgba(59,130,246,.08);border-color:rgba(59,130,246,.2);color:#2563eb;font-weight:600;">OP Clinic Hours</span>`;
    }
  }

  // Contact info
  const phoneAnchor = document.getElementById("hospitalPhone");
  if (phoneAnchor) { phoneAnchor.href = `tel:${hospital.phone}`; phoneAnchor.textContent = hospital.phone; }

  const emergencyBlock = document.getElementById("hospitalEmergency");
  if (emergencyBlock) emergencyBlock.textContent = hospital.emergency;

  const addressBlock = document.getElementById("hospitalAddress");
  if (addressBlock) addressBlock.textContent = hospital.address;

  // Google Maps link — coords-based when available, text-based fallback
  const mapsAnchor = document.getElementById("hospitalMaps");
  if (mapsAnchor) {
    mapsAnchor.href = buildGoogleMapsSearchUrl(hospital);
  }

  feather.replace();
}

// ── Google Maps URLs ──────────────────────────────────────────────

/**
 * Builds a Google Maps search URL (for the "Open in Google Maps" link).
 * Uses coords + name for precise pin with label context.
 */
function buildGoogleMapsSearchUrl(hospital) {
  // Prefer explicit gmapsUrl if present
  if (hospital.gmapsUrl) {
    return hospital.gmapsUrl;
  }

  if (hospital.coords && Array.isArray(hospital.coords) && hospital.coords.length === 2) {
    const [lat, lng] = hospital.coords;
    if (isFinite(lat) && isFinite(lng)) {
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
  }
  const query = [hospital.name, hospital.address, 'Chennai', 'Tamil Nadu', 'India']
    .filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

// ── UI helpers ────────────────────────────────────────────────────

function showError(message) {
  const container = document.getElementById("detailsCardContainer");
  if (container) {
    container.innerHTML = `
      <div style="background:#fff5f5;padding:3rem;text-align:center;border-radius:var(--radius-md);border:1px solid #fca5a5;color:#b91c1c;margin:2rem 0;">
        <i data-feather="alert-octagon" style="width:48px;height:48px;stroke:#b91c1c;margin-bottom:1rem;"></i>
        <h3 style="font-family:var(--font-heading);margin-bottom:0.5rem;font-weight:700;">Error Loading Details</h3>
        <p style="font-size:0.95rem;margin-bottom:1.5rem;">${message}</p>
        <a href="directory.html" class="btn-card-details" style="display:inline-flex;justify-content:center;text-decoration:none;width:auto;margin:0 auto;">Back to Directory</a>
      </div>`;
    if (typeof feather !== 'undefined') feather.replace();
  }
}

function setupEventListeners() {
  const emergencySosBtn = document.getElementById("emergencySosBtn");
  if (emergencySosBtn) {
    emergencySosBtn.addEventListener("click", () => { window.location.href = "emergency.html"; });
  }
}
