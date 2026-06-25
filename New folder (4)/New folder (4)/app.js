// Utility Functions for Global App Usage
// v2.0 — Coords-preferred Maps URLs, enhanced validation

/**
 * Generates a reliable Google Maps search URL for a hospital.
 *
 * Strategy:
 * - Uses stored coordinates when available (most accurate).
 * - Falls back to name + address text search when coords missing.
 */
function getVerifiedMapsUrl(hospital) {
  // Prefer explicit gmapsUrl if present
  if (hospital.gmapsUrl) {
    return hospital.gmapsUrl;
  }

  // Prefer coords for precise pin
  if (hospital.coords && Array.isArray(hospital.coords) && hospital.coords.length === 2) {
    const [lat, lng] = hospital.coords;
    if (typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng)) {
      return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
  }

  // Fallback: text-based search
  const queryParts = [];
  if (hospital.name) queryParts.push(hospital.name);
  if (hospital.address && hospital.address.trim()) queryParts.push(hospital.address.trim());
  queryParts.push('Chennai', 'Tamil Nadu', 'India');

  const encodedQuery = encodeURIComponent(queryParts.join(', '));
  return `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`;
}

/**
 * Generates a Google Maps directions URL for a hospital.
 * Uses user's current location (from GeoLocationManager if available) as origin.
 */
function getDirectionsUrl(hospital) {
  // Build destination
  let destination;
  if (hospital.coords && Array.isArray(hospital.coords) && hospital.coords.length === 2) {
    destination = `${hospital.coords[0]},${hospital.coords[1]}`;
  } else {
    const query = [hospital.name, hospital.address, 'Chennai', 'Tamil Nadu', 'India']
      .filter(Boolean).join(', ');
    destination = encodeURIComponent(query);
  }

  // Build origin from GeoLocationManager
  if (typeof GeoLocationManager !== 'undefined') {
    const pos = GeoLocationManager.getPosition();
    if (pos && isFinite(pos.lat) && isFinite(pos.lng)) {
      return `https://www.google.com/maps/dir/?api=1&origin=${pos.lat},${pos.lng}&destination=${destination}&travelmode=driving`;
    }
  }

  // No user coords — let Google detect origin
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
}

/**
 * Runs a validation check across the global hospitalsDb array
 * and warns about any data anomalies (duplicates, missing coords, missing addresses).
 */
function runHospitalDataValidation() {
  if (typeof hospitalsDb === 'undefined' || !Array.isArray(hospitalsDb)) return;

  let bugsFound = 0;
  const seenIds = new Set();
  const seenDetails = new Set();
  const seenCoords = new Map();

  hospitalsDb.forEach(hosp => {
    // 1. Missing or Malformed Coordinates
    if (!hosp.coords || !Array.isArray(hosp.coords) || hosp.coords.length !== 2) {
      console.warn(`[Data] ${hosp.id}: Missing coordinates.`);
      bugsFound++;
    } else {
      const [lat, lng] = hosp.coords;
      if (typeof lat !== 'number' || typeof lng !== 'number') {
        console.warn(`[Data] ${hosp.id}: Invalid coordinate types.`);
        bugsFound++;
      } else if (lat > 79 && lat < 81 && lng > 12 && lng < 14) {
        // Swapped lat/lng detection
        console.warn(`[Data] ${hosp.id}: Coordinates appear SWAPPED (lat=${lat}, lng=${lng}).`);
        bugsFound++;
      } else if (lat < 12 || lat > 14 || lng < 79 || lng > 81) {
        console.warn(`[Data] ${hosp.id}: Coordinates outside Chennai (${lat}, ${lng}).`);
        bugsFound++;
      } else {
        // Check for duplicate coords
        const coordKey = `${lat.toFixed(5)},${lng.toFixed(5)}`;
        if (seenCoords.has(coordKey)) {
          console.warn(`[Data] ${hosp.id}: Duplicate coordinates with ${seenCoords.get(coordKey)} (${coordKey}).`);
          bugsFound++;
        }
        seenCoords.set(coordKey, hosp.id);
      }
    }

    // 2. Missing Address Data
    if (!hosp.address || hosp.address.trim() === '') {
      console.warn(`[Data] ${hosp.id}: Missing address.`);
      bugsFound++;
    }

    // 3. Duplicate Hospital Entries (by ID)
    if (seenIds.has(hosp.id)) {
      console.warn(`[Data] ${hosp.id}: DUPLICATE ID.`);
      bugsFound++;
    }
    seenIds.add(hosp.id);

    // 4. Duplicate Hospital Entries (by Name + Ward)
    const detailKey = `${hosp.name.toLowerCase().trim()}-${(hosp.ward || '').trim()}`;
    if (seenDetails.has(detailKey)) {
      console.warn(`[Data] ${hosp.id}: Duplicate of "${hosp.name}" in ward "${hosp.ward}".`);
      bugsFound++;
    }
    seenDetails.add(detailKey);

    // 5. Check Google Maps URL format
    if (hosp.gmapsUrl && !hosp.gmapsUrl.startsWith('https://www.google.com/maps')) {
      console.warn(`[Data] ${hosp.id}: Invalid Google Maps URL format.`);
      bugsFound++;
    }
  });

  if (bugsFound > 0) {
    console.warn(`Hospital Data Validation: ${bugsFound} issues found in ${hospitalsDb.length} records.`);
  } else {
    console.info(`Hospital Data Validation: All ${hospitalsDb.length} records OK.`);
  }
}

// Run validation on load (deferred to not block rendering)
if (typeof window !== 'undefined') {
  setTimeout(runHospitalDataValidation, 500);
}

// --- Dynamic Custom Navigation Dropdown and Department Banners ---
document.addEventListener('DOMContentLoaded', () => {
  // 1. Transform nav-select elements to custom dropdowns
  const selectElements = document.querySelectorAll('select.nav-select');
  selectElements.forEach(select => {
    // Create custom wrapper
    const wrapper = document.createElement('div');
    wrapper.className = 'custom-nav-dropdown';
    
    // Create trigger button
    const trigger = document.createElement('button');
    trigger.className = 'custom-dropdown-trigger';
    trigger.type = 'button';
    trigger.innerHTML = `
      <span>Departments</span>
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
    `;
    
    // Create menu
    const menu = document.createElement('div');
    menu.className = 'custom-dropdown-menu';
    
    const menuInner = document.createElement('div');
    menuInner.className = 'custom-dropdown-menu-inner';
    
    // Get active file name
    const currentFilename = window.location.pathname.split('/').pop().toLowerCase() || 'index.html';
    
    // Add options
    Array.from(select.options).forEach(opt => {
      // Skip the default placeholder "Departments"
      if (!opt.value) return;
      
      const item = document.createElement('a');
      item.className = 'custom-dropdown-item';
      
      // Map option value to page filename
      const targetFilename = opt.value.toLowerCase().replace(/ \/ /g, '-').replace(/ /g, '-') + '.html';
      
      // Set active state
      if (currentFilename === targetFilename) {
        item.classList.add('active');
      }
      
      item.href = targetFilename;
      item.textContent = opt.textContent;
      menuInner.appendChild(item);
    });
    
    menu.appendChild(menuInner);
    wrapper.appendChild(trigger);
    wrapper.appendChild(menu);
    
    // Hide the original select and insert the custom dropdown
    select.classList.add('nav-select-hidden');
    select.parentNode.insertBefore(wrapper, select);
    
    // Toggle dropdown open/close on click
    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isActive = wrapper.classList.contains('active');
      document.querySelectorAll('.custom-nav-dropdown').forEach(d => d.classList.remove('active'));
      if (!isActive) {
        wrapper.classList.add('active');
      }
    });
  });
  
  // Close all custom dropdowns when clicking anywhere outside
  document.addEventListener('click', () => {
    document.querySelectorAll('.custom-nav-dropdown').forEach(d => d.classList.remove('active'));
  });
  
  // 2. Configure department-specific banners dynamically
  const bannerContainer = document.querySelector('.hero-banner-container');
  if (bannerContainer && window.defaultDepartmentFilter) {
    const deptName = window.defaultDepartmentFilter;
    
    // Map of departments to Feather icons
    const deptIconMap = {
      "Cardiology": "heart",
      "Dentistry": "smile",
      "Dermatology": "shield",
      "ENT": "volume-2",
      "Ophthalmology": "eye",
      "Neurology": "zap",
      "Neurosurgery": "cpu",
      "Orthopedics": "activity",
      "Pediatrics": "users",
      "Gynecology": "heart",
      "Urology": "droplet",
      "Nephrology": "filter",
      "Gastroenterology": "database",
      "Pulmonology": "wind",
      "Oncology": "sun",
      "Psychiatry": "help-circle",
      "Physiotherapy": "trending-up",
      "Radiology": "image",
      "Emergency Care": "alert-triangle",
      "ICU / Critical Care": "thermometer"
    };
    
    const iconName = deptIconMap[deptName] || "activity";
    const deptClass = 'dept-' + deptName.toLowerCase().replace(/ \/ /g, '-').replace(/ /g, '-');
    
    // Add banner and department class styles
    bannerContainer.classList.add('dept-banner', deptClass);
    
    // Hide default generic banner image
    const defaultImg = bannerContainer.querySelector('.hero-banner-img');
    if (defaultImg) {
      defaultImg.style.display = 'none';
    }
    
    // Add dynamic floating icon overlay
    if (!bannerContainer.querySelector('.floating-banner-icon')) {
      const iconContainer = document.createElement('div');
      iconContainer.className = 'floating-banner-icon';
      iconContainer.innerHTML = `<i data-feather="${iconName}"></i>`;
      bannerContainer.appendChild(iconContainer);
      
      // Re-trigger Feather icons replacement so the new icon is rendered
      if (typeof feather !== 'undefined') {
        feather.replace();
      }
    }
  }
});
