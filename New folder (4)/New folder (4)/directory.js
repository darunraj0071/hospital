// Search, Filter and Listing Logic for hospital.livechennai.com Directory
// v2.0 — Fuzzy search, debounced input, normalized matching
let currentPage = 1;
const itemsPerPage = 20;
let filteredHospitals = [...hospitalsDb];
let _searchDebounceTimer = null;

document.addEventListener("DOMContentLoaded", () => {
  feather.replace();
  populateFilterOptions();
  
  // Parse department selection from global variable or URL query parameter
  const departmentFilter = document.getElementById("departmentFilter");
  if (departmentFilter) {
    if (window.defaultDepartmentFilter) {
      departmentFilter.value = window.defaultDepartmentFilter;
    } else {
      const urlParams = new URLSearchParams(window.location.search);
      const deptParam = urlParams.get('dept');
      if (deptParam) {
        departmentFilter.value = deptParam;
      }
    }
  }
  
  filterHospitals();
  setupEventListeners();
});

// ── Search Normalization & Fuzzy Matching ─────────────────────────

/**
 * Normalize a string for search: lowercase, strip punctuation, collapse whitespace.
 */
function normalizeSearch(str) {
  return (str || '')
    .toLowerCase()
    .replace(/[.\-\/\\()\[\]{}'",;:!@#$%^&*+=~`]/g, ' ')  // punctuation → space
    .replace(/\s+/g, ' ')  // collapse whitespace
    .trim();
}

/**
 * Noise words to ignore during matching — common in hospital names.
 */
const NOISE_WORDS = new Set([
  'pvt', 'ltd', 'private', 'limited', 'the', 'and', 'of', 'for', 'in', 'at'
]);

/**
 * Compute Levenshtein distance between two strings.
 * Used for fuzzy matching of misspellings.
 */
function levenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = b.charAt(i - 1) === a.charAt(j - 1) ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[b.length][a.length];
}

/**
 * Check if a query token fuzzy-matches a target token.
 * Exact substring match → true (best).
 * For words > 3 chars: Levenshtein distance ≤ 2 → true (fuzzy).
 */
function fuzzyTokenMatch(queryToken, targetToken) {
  if (targetToken.includes(queryToken)) return true;
  if (queryToken.length > 3 && targetToken.length > 3) {
    return levenshtein(queryToken, targetToken) <= 2;
  }
  return false;
}

/**
 * Score how well a hospital matches a search query.
 * Returns 0 (no match) or positive score (higher = better match).
 */
function scoreHospitalMatch(hospital, queryTokens) {
  if (queryTokens.length === 0) return 1; // empty query matches all

  const nameNorm = normalizeSearch(hospital.name);
  const addrNorm = normalizeSearch(hospital.address);
  const zoneNorm = normalizeSearch(hospital.zone);
  const wardNorm = normalizeSearch(hospital.ward);
  const specsNorm = hospital.specializations.map(s => normalizeSearch(s)).join(' ');

  // Combined searchable text
  const allText = `${nameNorm} ${addrNorm} ${zoneNorm} ${wardNorm} ${specsNorm}`;

  // Split target into tokens (for token-level fuzzy matching)
  const targetTokens = allText.split(' ').filter(t => t.length > 0);

  let score = 0;
  let allMatch = true;

  for (const qt of queryTokens) {
    if (NOISE_WORDS.has(qt)) continue; // skip noise words in query

    let tokenMatched = false;

    // Exact substring in name (highest priority)
    if (nameNorm.includes(qt)) {
      score += 10;
      tokenMatched = true;
    }
    // Exact substring in address
    else if (addrNorm.includes(qt)) {
      score += 5;
      tokenMatched = true;
    }
    // Exact substring in zone/ward/specs
    else if (zoneNorm.includes(qt) || wardNorm.includes(qt) || specsNorm.includes(qt)) {
      score += 3;
      tokenMatched = true;
    }
    // Fuzzy token match against any target token
    else {
      for (const tt of targetTokens) {
        if (fuzzyTokenMatch(qt, tt)) {
          score += 2;
          tokenMatched = true;
          break;
        }
      }
    }

    if (!tokenMatched) {
      allMatch = false;
    }
  }

  // All query tokens must match something for a positive score
  return allMatch ? score : 0;
}

// Dynamically populate Zone dropdown filters from data
function populateFilterOptions() {
  const zoneFilter = document.getElementById("zoneFilter");
  if (!zoneFilter) return;
  const uniqueZones = [...new Set(hospitalsDb.map(h => h.zone))].filter(z => z).sort();

  uniqueZones.forEach(zone => {
    const opt = document.createElement("option");
    opt.value = zone;
    opt.textContent = zone;
    zoneFilter.appendChild(opt);
  });
}

// Update Wards list dynamically based on the selected Zone
function updateWardOptions(selectedZone) {
  const wardFilter = document.getElementById("wardFilter");
  if (!wardFilter) return;
  wardFilter.innerHTML = '<option value="">All Wards</option>';

  if (!selectedZone) return;

  const uniqueWards = [...new Set(
    hospitalsDb.filter(h => h.zone === selectedZone).map(h => h.ward)
  )].filter(w => w).sort();

  uniqueWards.forEach(ward => {
    const opt = document.createElement("option");
    opt.value = ward;
    opt.textContent = `Ward ${ward}`;
    wardFilter.appendChild(opt);
  });
}

// Render filtered hospital list with pagination
function renderHospitals() {
  const container = document.getElementById("hospitalsContainer");
  const countSpan = document.querySelector("#resultsCount span");
  if (!container || !countSpan) return;

  container.innerHTML = "";
  countSpan.textContent = filteredHospitals.length;

  if (filteredHospitals.length === 0) {
    container.innerHTML = `
      <div style="background: var(--bg-card); padding: 3rem; text-align: center; border-radius: var(--radius-lg); border: 1px dashed var(--border-light); color: var(--text-secondary);">
        <i data-feather="alert-circle" style="width: 48px; height: 48px; stroke: var(--text-muted); margin-bottom: 1rem;"></i>
        <h4 style="color: var(--text-primary); font-family: var(--font-heading); font-size: 1.2rem; margin-bottom: 0.5rem;">No Hospitals Found</h4>
        <p style="font-size: 0.9rem;">Try adjusting search terms, zones, or wards.</p>
      </div>
    `;
    renderPagination(0);
    feather.replace();
    return;
  }

  // Calculate slice indices for pagination
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, filteredHospitals.length);
  const pageItems = filteredHospitals.slice(startIndex, endIndex);

  pageItems.forEach(hosp => {
    const specsHtml = hosp.specializations.map(spec => `<span class="card-spec-badge">${spec}</span>`).join("");

    const imgHtml = hosp.image 
        ? `<img src="${hosp.image}" alt="${hosp.name}" style="width: 60px; height: 60px; object-fit: cover; border-radius: 8px; border: 1px solid var(--border-light); flex-shrink: 0;">`
        : `<div style="width: 60px; height: 60px; background: var(--bg-body); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--text-muted); flex-shrink: 0;"><i data-feather="image"></i></div>`;

    const card = document.createElement("div");
    card.className = "hospital-card";
    card.id = `card-${hosp.id}`;
    card.innerHTML = `
      <div class="card-top">
        <div style="display: flex; gap: 1rem; align-items: flex-start;">
          ${imgHtml}
          <div class="hosp-info-header">
            <h3>${hosp.name}</h3>
            <span class="hosp-area"><i data-feather="map-pin"></i> Zone: ${hosp.zone} • Ward: ${hosp.ward}</span>
          </div>
        </div>
        ${hosp.is247 ? `<span class="badge-247">24/7 Open</span>` : ''}
      </div>
      
      <div class="card-body">
        <div class="body-item"><i data-feather="map"></i> <span style="display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${hosp.address}">${hosp.address}</span></div>
        <div class="body-item emergency-text"><i data-feather="phone-call"></i> <span>ER Desk: ${hosp.emergency.split('(')[0].trim()}</span></div>
      </div>
      
      <div class="card-tags">
        ${specsHtml}
      </div>
      
      <div class="card-actions">
        <button class="btn-card-details" onclick="window.location.href = 'details.html?id=${hosp.id}'; event.stopPropagation();" style="width: 100%; justify-content: center;">
          <i data-feather="info"></i> View Details & Doctors
        </button>
      </div>
    `;

    // Clicking the card redirects to details page
    card.addEventListener("click", () => {
      window.location.href = `details.html?id=${hosp.id}`;
    });

    container.appendChild(card);
  });

  renderPagination(filteredHospitals.length);
  feather.replace();
}

// Renders pagination control panel at bottom
function renderPagination(totalItems) {
  let pagDiv = document.getElementById("paginationContainer");
  if (!pagDiv) {
    pagDiv = document.createElement("div");
    pagDiv.id = "paginationContainer";
    pagDiv.style.display = "flex";
    pagDiv.style.justifyContent = "center";
    pagDiv.style.marginTop = "3rem";
    pagDiv.style.padding = "1rem 0";
    pagDiv.style.fontFamily = "arial, sans-serif";
    document.querySelector(".hospitals-pane").appendChild(pagDiv);
  }

  if (totalItems <= itemsPerPage) {
    pagDiv.innerHTML = "";
    return;
  }

  const totalPages = Math.ceil(totalItems / itemsPerPage);

  let startPage = Math.max(1, currentPage - 4);
  let endPage = Math.min(totalPages, startPage + 9);
  if (endPage - startPage < 9) {
    startPage = Math.max(1, endPage - 9);
  }

  // Previous
  let html = `
    <button class="btn-card-details" style="padding: 0.5rem 1rem; border-radius: var(--radius-sm); margin-right: 15px; ${currentPage === 1 ? 'opacity: 0.4; cursor: not-allowed;' : ''}" ${currentPage > 1 ? `onclick="changePage(${currentPage - 1})"` : 'disabled'}>
      <i data-feather="chevron-left"></i> Prev
    </button>
  `;

  // numbers
  html += `<div style="display: flex; gap: 0.35rem; align-items: center;">`;
  for (let i = startPage; i <= endPage; i++) {
    const isActive = (i === currentPage);
    const bg = isActive ? 'var(--primary-red)' : 'var(--bg-card)';
    const textCol = isActive ? '#ffffff' : 'var(--text-secondary)';
    const border = isActive ? '1px solid var(--primary-red)' : '1px solid var(--border-light)';

    html += `
      <button style="background: ${bg}; color: ${textCol}; border: ${border}; border-radius: var(--radius-sm); min-width: 38px; height: 38px; display: flex; align-items: center; justify-content: center; cursor: pointer; font-family: var(--font-heading); font-weight: ${isActive ? '700' : '500'}; transition: all 0.2s; padding: 0 0.5rem;" onclick="changePage(${i})" onmouseover="if(!${isActive}) { this.style.borderColor='var(--primary-red)'; this.style.color='var(--primary-red)'; }" onmouseout="if(!${isActive}) { this.style.borderColor='var(--border-light)'; this.style.color='var(--text-secondary)'; }">
        ${i}
      </button>
    `;
  }
  html += `</div>`;

  // Next
  html += `
    <button class="btn-card-details" style="padding: 0.5rem 1rem; border-radius: var(--radius-sm); margin-left: 15px; ${currentPage === totalPages ? 'opacity: 0.4; cursor: not-allowed;' : ''}" ${currentPage < totalPages ? `onclick="changePage(${currentPage + 1})"` : 'disabled'}>
      Next <i data-feather="chevron-right"></i>
    </button>
  `;

  pagDiv.innerHTML = html;
}

window.changePage = function(targetPage) {
  currentPage = targetPage;
  renderHospitals();
  const filterCard = document.getElementById("searchFiltersCard");
  if (filterCard) {
    filterCard.scrollIntoView({ behavior: 'smooth' });
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
};

// ── Search & Filter execution logic ───────────────────────────────

function filterHospitals() {
  const queryInput = document.getElementById("searchInput");
  const zoneFilter = document.getElementById("zoneFilter");
  const wardFilter = document.getElementById("wardFilter");
  const availabilityFilter = document.getElementById("availabilityFilter");
  const departmentFilter = document.getElementById("departmentFilter");

  const rawQuery = queryInput ? queryInput.value.trim() : "";
  const queryNorm = normalizeSearch(rawQuery);
  const queryTokens = queryNorm.split(' ').filter(t => t.length > 0);

  const zoneValue = zoneFilter ? zoneFilter.value : "";
  const wardValue = wardFilter ? wardFilter.value : "";
  const timeValue = availabilityFilter ? availabilityFilter.value : "";
  const specValue = departmentFilter ? departmentFilter.value : (window.defaultDepartmentFilter || "");

  // Score and filter
  const scored = [];
  hospitalsDb.forEach(hosp => {
    const matchesZone = zoneValue === "" || hosp.zone === zoneValue;
    const matchesWard = wardValue === "" || hosp.ward === wardValue;
    const matchesTime = timeValue === "" || (timeValue === "open" && hosp.is247);
    const matchesSpec = specValue === "" || hosp.specializations.includes(specValue);

    if (!matchesZone || !matchesWard || !matchesTime || !matchesSpec) return;

    const score = scoreHospitalMatch(hosp, queryTokens);
    if (score > 0) {
      scored.push({ hospital: hosp, score: score });
    }
  });

  // Sort by score (highest first) for search queries, preserve original order for no query
  if (queryTokens.length > 0) {
    scored.sort((a, b) => b.score - a.score);
  }

  filteredHospitals = scored.map(s => s.hospital);

  currentPage = 1;
  renderHospitals();
}

function setupEventListeners() {
  const searchInput = document.getElementById("searchInput");
  const zoneFilter = document.getElementById("zoneFilter");
  const wardFilter = document.getElementById("wardFilter");
  const availabilityFilter = document.getElementById("availabilityFilter");
  const departmentFilter = document.getElementById("departmentFilter");
  const emergencySosBtn = document.getElementById("emergencySosBtn");

  // Debounced search input — 300ms delay to avoid excessive re-renders
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      if (_searchDebounceTimer) clearTimeout(_searchDebounceTimer);
      _searchDebounceTimer = setTimeout(filterHospitals, 300);
    });
  }

  if (zoneFilter) {
    zoneFilter.addEventListener("change", (e) => {
      updateWardOptions(e.target.value);
      filterHospitals();
    });
  }
  if (wardFilter) wardFilter.addEventListener("change", filterHospitals);
  if (availabilityFilter) availabilityFilter.addEventListener("change", filterHospitals);
  if (departmentFilter) departmentFilter.addEventListener("change", filterHospitals);
  if (emergencySosBtn) {
    emergencySosBtn.addEventListener("click", () => {
      window.location.href = "emergency.html";
    });
  }
}
