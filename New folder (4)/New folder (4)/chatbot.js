/**
 * hospital.livechennai.com AI Chatbot Assistant
 * Dynamically embeds a floating chat widget and responds contextually using hospitals database.
 */

(function () {
  // 1. Ensure hospitals data is loaded
  if (typeof hospitalsDb === 'undefined') {
    const script = document.createElement('script');
    script.src = 'data.js';
    document.head.appendChild(script);
  }

  // 2. Wait for DOM content to load to inject UI
  document.addEventListener('DOMContentLoaded', () => {
    injectChatbotUI();
    initChatbotEvents();
  });

  // 3. Inject Chatbot HTML into the page
  function injectChatbotUI() {
    // Check if it already exists
    if (document.getElementById('chatbot-widget')) return;

    const widgetContainer = document.createElement('div');
    widgetContainer.id = 'chatbot-widget';
    widgetContainer.innerHTML = `
      <!-- Toggle Button -->
      <button class="chatbot-toggle-btn" id="chatbotToggleBtn" title="Chat with hospital.livechennai.com AI">
        <i data-feather="message-square"></i>
      </button>

      <!-- Chat window container -->
      <div class="chatbot-container" id="chatbotContainer">
        <!-- Header -->
        <div class="chatbot-header">
          <div class="chatbot-header-info">
            <div class="chatbot-header-avatar">
              <i data-feather="cpu"></i>
            </div>
            <div class="chatbot-header-text">
              <h4>hospital.livechennai.com AI</h4>
              <div class="chatbot-header-status">Online</div>
            </div>
          </div>
          <button class="chatbot-close-btn" id="chatbotCloseBtn">
            <i data-feather="x"></i>
          </button>
        </div>

        <!-- Messages Area -->
        <div class="chatbot-messages" id="chatbotMessages">
          <div class="chatbot-message bot">
            <div class="chatbot-message-content">
              Vanakkam! 🙏 I am hospital.livechennai.com AI Assistant. How can I help you find medical centers, child welfare clinics, or get emergency help today?
            </div>
            <div class="chatbot-message-time">${getCurrentTime()}</div>
          </div>
        </div>

        <!-- Suggestion Chips -->
        <div class="chatbot-suggestions">
          <button class="chatbot-suggestion-btn" data-query="Cardiology">Cardiology</button>
          <button class="chatbot-suggestion-btn" data-query="Dentistry">Dentistry</button>
          <button class="chatbot-suggestion-btn" data-query="Neurology">Neurology</button>
          <button class="chatbot-suggestion-btn" data-query="Pediatrics">Pediatrics</button>
        </div>

        <!-- Input Area -->
        <div class="chatbot-input-area">
          <input type="text" class="chatbot-input" id="chatbotInput" placeholder="Ask about clinics, zones, ward, or timing..." />
          <button class="chatbot-send-btn" id="chatbotSendBtn">
            <i data-feather="send"></i>
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(widgetContainer);

    // Replace feather icons for newly injected elements
    if (typeof feather !== 'undefined') {
      feather.replace();
    }
  }

  // 4. Initialize chatbot event listeners
  function initChatbotEvents() {
    const toggleBtn = document.getElementById('chatbotToggleBtn');
    const closeBtn = document.getElementById('chatbotCloseBtn');
    const container = document.getElementById('chatbotContainer');
    const sendBtn = document.getElementById('chatbotSendBtn');
    const input = document.getElementById('chatbotInput');
    const messages = document.getElementById('chatbotMessages');
    const suggestions = document.querySelectorAll('.chatbot-suggestion-btn');

    // Toggle click
    toggleBtn.addEventListener('click', () => {
      container.classList.toggle('active');
      const isActive = container.classList.contains('active');
      
      // Toggle toggle button icon
      toggleBtn.innerHTML = isActive 
        ? '<i data-feather="x"></i>' 
        : '<i data-feather="message-square"></i>';
      
      if (typeof feather !== 'undefined') {
        feather.replace();
      }

      if (isActive) {
        input.focus();
        scrollToBottom();
      }
    });

    // Close click
    closeBtn.addEventListener('click', () => {
      container.classList.remove('active');
      toggleBtn.innerHTML = '<i data-feather="message-square"></i>';
      if (typeof feather !== 'undefined') {
        feather.replace();
      }
    });

    // Send on button click
    sendBtn.addEventListener('click', handleUserMessage);

    // Send on enter key
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        handleUserMessage();
      }
    });

    // Suggestion chips click
    suggestions.forEach(btn => {
      btn.addEventListener('click', () => {
        const query = btn.getAttribute('data-query');
        sendMessage(query);
      });
    });
  }

  // 5. Handle user message submission
  function handleUserMessage() {
    const input = document.getElementById('chatbotInput');
    const query = input.value.trim();
    if (!query) return;

    input.value = '';
    sendMessage(query);
  }

  // 6. Send and display message
  function sendMessage(text) {
    appendMessage(text, 'user');
    showTypingIndicator();

    // Contextual response generation with custom typing lag
    setTimeout(() => {
      removeTypingIndicator();
      const response = generateResponse(text);
      appendMessage(response, 'bot');
    }, 800 + Math.random() * 400);
  }

  // 7. Append message to chat screen
  function appendMessage(text, sender) {
    const messages = document.getElementById('chatbotMessages');
    const msgDiv = document.createElement('div');
    msgDiv.className = `chatbot-message ${sender}`;
    msgDiv.innerHTML = `
      <div class="chatbot-message-content">${text}</div>
      <div class="chatbot-message-time">${getCurrentTime()}</div>
    `;
    messages.appendChild(msgDiv);
    scrollToBottom();
  }

  // 8. Show / Hide Typing Indicator
  function showTypingIndicator() {
    const messages = document.getElementById('chatbotMessages');
    if (document.getElementById('chatbotTyping')) return;

    const typingDiv = document.createElement('div');
    typingDiv.id = 'chatbotTyping';
    typingDiv.className = 'chatbot-typing-indicator';
    typingDiv.innerHTML = `
      <div class="chatbot-typing-dot"></div>
      <div class="chatbot-typing-dot"></div>
      <div class="chatbot-typing-dot"></div>
    `;
    messages.appendChild(typingDiv);
    scrollToBottom();
  }

  function removeTypingIndicator() {
    const indicator = document.getElementById('chatbotTyping');
    if (indicator) indicator.remove();
  }

  // 9. Auto-scroll to bottom of chat
  function scrollToBottom() {
    const messages = document.getElementById('chatbotMessages');
    messages.scrollTop = messages.scrollHeight;
  }

  // Helper helper to get current HH:MM AM/PM
  function getCurrentTime() {
    const d = new Date();
    let hours = d.getHours();
    let minutes = d.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12; // 12 instead of 0
    minutes = minutes < 10 ? '0' + minutes : minutes;
    return `${hours}:${minutes} ${ampm}`;
  }

  // 10. Intelligent database lookup engine (Acts as dynamic LLM)
  function generateResponse(query) {
    const q = query.toLowerCase();

    // Check data database state
    if (typeof hospitalsDb === 'undefined' || !Array.isArray(hospitalsDb)) {
      return "I'm still loading the Chennai Corporation hospital directory data. Please try again in a second!";
    }

    // 1. Emergency queries
    if (q.includes('emergency') || q.includes('sos') || q.includes('ambulance') || q.includes('police') || q.includes('helpline') || q.includes('108') || q.includes('1913') || q.includes('emergency line')) {
      return `
        <strong>🚨 Chennai Emergency Contact Desk:</strong><br/>
        • <strong>Ambulance:</strong> <a href="tel:108" style="color:var(--primary-red);font-weight:700;">108</a> (Free Medical SOS)<br/>
        • <strong>GCC Corp Helpline:</strong> <a href="tel:1913" style="color:var(--primary-red);font-weight:700;">1913</a> (Central Corporation Desk)<br/>
        • <strong>Police Control:</strong> <a href="tel:100" style="color:var(--primary-red);font-weight:700;">100</a><br/>
        • <strong>Fire casualty:</strong> <a href="tel:101" style="color:var(--primary-red);font-weight:700;">101</a><br/>
        <br/>
        For detail lists of hotlines, view our <a href="emergency.html" style="color:var(--primary-red);font-weight:600;">Emergency SOS Page</a>.
      `;
    }

    // 2. 24/7 Queries
    if (q.includes('24/7') || q.includes('24 hours') || q.includes('day and night') || q.includes('open always')) {
      const results = hospitalsDb.filter(h => h.is247).slice(0, 5);
      let listHtml = results.map(h => `
        <div style="margin-bottom: 0.5rem; border-left: 2px solid #16a34a; padding-left: 0.5rem;">
          <a href="details.html?id=${h.id}" style="font-weight:700; color:var(--primary-red); text-decoration:none;">${h.name}</a><br/>
          <span style="font-size:0.75rem; color:var(--text-muted);">Zone: ${h.zone} • Phone: ${h.phone}</span>
        </div>
      `).join('');

      return `
        <strong>🟢 24/7 Open Medical Centers:</strong><br/>
        Here are some key municipal hospitals open 24/7 in Chennai:<br/><br/>
        ${listHtml}
        <br/>
        Use the <a href="directory.html" style="color:var(--primary-red);font-weight:600;">Search Directory</a> to filter all 24/7 clinics.
      `;
    }

    // 3. About / Website Developer Info
    if (q.includes('about') || q.includes('who made') || q.includes('creator') || q.includes('website') || q.includes('developer') || q.includes('powered by')) {
      return `
        <strong>ℹ️ About hospital.livechennai.com:</strong><br/>
        This platform is a comprehensive medical directory mapping municipal health centers, UPHCs, and top private and government hospitals in Chennai's 15 Zones.<br/><br/>
        For full coverage and features list, visit our <a href="about.html" style="color:var(--primary-red);font-weight:600;">About Us page</a>.
      `;
    }

    // 4. Doctor consultations / rosters
    if (q.includes('doctor') || q.includes('roster') || q.includes('schedule') || q.includes('timings') || q.includes('time') || q.includes('consult')) {
      return `
        <strong>📅 Doctor Consult Roster & Timings:</strong><br/>
        Duty charts and timing lists are available on each hospital's detail card. Please search for a hospital and click <strong>"View Details & Doctors"</strong> to access the roster.
      `;
    }

    // 5. Department specialization query mapping
    const matchedDept = findMatchedDepartment(q);
    if (matchedDept) {
      const results = hospitalsDb.filter(h => 
        h.specializations && h.specializations.some(s => s.toLowerCase() === matchedDept.toLowerCase())
      ).slice(0, 5);

      if (results.length > 0) {
        let listHtml = results.map(h => `
          <div style="margin-bottom: 0.5rem; border-left: 2px solid var(--primary-red); padding-left: 0.5rem;">
            <a href="details.html?id=${h.id}" style="font-weight:700; color:var(--primary-red); text-decoration:none;">${h.name}</a><br/>
            <span style="font-size:0.75rem; color:var(--text-muted);">${h.address.substring(0, 50)}...</span>
          </div>
        `).join('');

        return `
          <strong>🏥 Top ${matchedDept} Centers:</strong><br/>
          Here are some top hospitals specializing in ${matchedDept} in Chennai:<br/><br/>
          ${listHtml}
          <br/>
          You can view all details on the dedicated <a href="${matchedDept.toLowerCase().replace(/ \/ /g, '-').replace(/ /g, '-') + '.html'}" style="color:var(--primary-red);font-weight:600;">${matchedDept} Page</a>.
        `;
      }
    }

    // 6. Zone query parsing (e.g. "Zone 8", "Zone 10")
    const zoneMatch = q.match(/zone\s*(\d+)/i);
    if (zoneMatch) {
      const zoneNum = zoneMatch[1];
      const results = hospitalsDb.filter(h => h.zone && h.zone.toLowerCase().includes(`zone ${zoneNum}`)).slice(0, 5);
      
      if (results.length > 0) {
        let listHtml = results.map(h => `
          <div style="margin-bottom: 0.5rem; border-left: 2px solid var(--primary-red); padding-left: 0.5rem;">
            <a href="details.html?id=${h.id}" style="font-weight:700; color:var(--primary-red); text-decoration:none;">${h.name}</a><br/>
            <span style="font-size:0.75rem; color:var(--text-secondary);">Ward: ${h.ward} • Phone: ${h.phone}</span>
          </div>
        `).join('');

        return `
          <strong>📍 Clinics in Zone ${zoneNum} (${results[0].zone.split('(')[1] || ''}</strong><br/>
          Here are top clinics registered in Zone ${zoneNum}:<br/><br/>
          ${listHtml}
        `;
      }
    }

    // 7. Ward query parsing (e.g. "Ward 108")
    const wardMatch = q.match(/ward\s*(\d+)/i);
    if (wardMatch) {
      const wardNum = wardMatch[1];
      const results = hospitalsDb.filter(h => h.ward && h.ward === wardNum).slice(0, 5);
      
      if (results.length > 0) {
        let listHtml = results.map(h => `
          <div style="margin-bottom: 0.5rem; border-left: 2px solid var(--primary-red); padding-left: 0.5rem;">
            <a href="details.html?id=${h.id}" style="font-weight:700; color:var(--primary-red); text-decoration:none;">${h.name}</a><br/>
            <span style="font-size:0.75rem; color:var(--text-muted);">${h.zone}</span>
          </div>
        `).join('');

        return `
          <strong>📌 Clinics in Ward ${wardNum}:</strong><br/>
          We found the following health centres in Ward ${wardNum}:<br/><br/>
          ${listHtml}
        `;
      }
    }

    // 8. Locality Keyword query
    const keywords = ['royapuram', 'adyar', 'velachery', 'nungambakkam', 'mylapore', 'perambur', 'ambattur', 'anna nagar', 't nagar', 'kodambakkam', 'egmore', 'washermanpet', 'triplicane', 'guindy', 'sholinganallur', 'perungudi', 'puzhal', 'madhavaram'];
    let matchedLocality = null;
    for (const kw of keywords) {
      if (q.includes(kw)) {
        matchedLocality = kw;
        break;
      }
    }

    if (matchedLocality) {
      const results = hospitalsDb.filter(h => 
        (h.name + " " + h.address + " " + h.zone).toLowerCase().includes(matchedLocality)
      ).slice(0, 5);

      if (results.length > 0) {
        let listHtml = results.map(h => `
          <div style="margin-bottom: 0.5rem; border-left: 2px solid var(--primary-red); padding-left: 0.5rem;">
            <a href="details.html?id=${h.id}" style="font-weight:700; color:var(--primary-red); text-decoration:none;">${h.name}</a><br/>
            <span style="font-size:0.75rem; color:var(--text-muted);">${h.address.substring(0, 50)}...</span>
          </div>
        `).join('');

        return `
          <strong>🔍 Clinics in ${matchedLocality.toUpperCase()}:</strong><br/>
          Here are some public clinics matching "${matchedLocality}":<br/><br/>
          ${listHtml}
        `;
      }
    }

    // 9. Check specific name matching (e.g. search hospital name directly)
    if (q.length > 3) {
      const results = hospitalsDb.filter(h => h.name.toLowerCase().includes(q)).slice(0, 4);
      if (results.length > 0) {
        let listHtml = results.map(h => `
          <div style="margin-bottom: 0.65rem; border-left: 2px solid var(--primary-red); padding-left: 0.5rem;">
            <a href="details.html?id=${h.id}" style="font-weight:700; color:var(--primary-red); text-decoration:none;">${h.name}</a><br/>
            <span style="font-size:0.75rem; color:var(--text-secondary); display:block; margin: 0.15rem 0;">Zone: ${h.zone} • Ward: ${h.ward}</span>
            <span style="font-size:0.75rem; color:var(--text-muted);">${h.address}</span>
          </div>
        `).join('');

        return `
          <strong>🏥 Matched Medical Center(s):</strong><br/>
          Here is what I found matching "${query}":<br/><br/>
          ${listHtml}
        `;
      }
    }

    // Default general answer
    return `
      I can help you search the database of Chennai Corporation health centers.<br/><br/>
      <strong>Try asking:</strong><br/>
      • <i>"Maternity clinics near Royapuram"</i><br/>
      • <i>"Hospitals open 24/7"</i><br/>
      • <i>"Emergency ambulance contact"</i><br/>
      • <i>"Which clinics are in Zone 8?"</i>
    `;
  }

  // Department finder helper function
  function findMatchedDepartment(q) {
    const qClean = q.toLowerCase();
    
    if (qClean.includes('cardio')) return 'Cardiology';
    if (qClean.includes('dent') || qClean.includes('tooth') || qClean.includes('teeth') || qClean.includes('dental')) return 'Dentistry';
    if (qClean.includes('derm') || qClean.includes('skin')) return 'Dermatology';
    if (qClean.includes('ent') || qClean.includes('ear') || qClean.includes('nose') || qClean.includes('throat')) return 'ENT';
    if (qClean.includes('eye') || qClean.includes('ophthalm')) return 'Ophthalmology';
    if (qClean.includes('neurosurgery')) return 'Neurosurgery';
    if (qClean.includes('neuro') || qClean.includes('brain')) return 'Neurology';
    if (qClean.includes('ortho') || qClean.includes('bone') || qClean.includes('joint')) return 'Orthopedics';
    if (qClean.includes('pediatr') || qClean.includes('child') || qClean.includes('kid') || qClean.includes('baby')) return 'Pediatrics';
    if (qClean.includes('gynec') || qClean.includes('gynaec') || qClean.includes('women')) return 'Gynecology';
    if (qClean.includes('urolog') || qClean.includes('urine')) return 'Urology';
    if (qClean.includes('nephrolog') || qClean.includes('kidney')) return 'Nephrology';
    if (qClean.includes('gastro') || qClean.includes('stomach') || qClean.includes('digest')) return 'Gastroenterology';
    if (qClean.includes('pulmon') || qClean.includes('lung') || qClean.includes('breath') || qClean.includes('asthma')) return 'Pulmonology';
    if (qClean.includes('oncolog') || qClean.includes('cancer') || qClean.includes('tumor')) return 'Oncology';
    if (qClean.includes('psychiatr') || qClean.includes('mental') || qClean.includes('mind')) return 'Psychiatry';
    if (qClean.includes('physio') || qClean.includes('rehab')) return 'Physiotherapy';
    if (qClean.includes('radiol') || qClean.includes('xray') || qClean.includes('scan') || qClean.includes('mri')) return 'Radiology';
    if (qClean.includes('icu') || qClean.includes('critical')) return 'ICU / Critical Care';
    if (qClean.includes('emergency') || qClean.includes('sos')) return 'Emergency Care';
    
    const depts = [
      "Cardiology", "Dentistry", "Dermatology", "ENT", "Ophthalmology",
      "Neurology", "Neurosurgery", "Orthopedics", "Pediatrics", "Gynecology",
      "Urology", "Nephrology", "Gastroenterology", "Pulmonology", "Oncology",
      "Psychiatry", "Physiotherapy", "Radiology", "Emergency Care", "ICU / Critical Care"
    ];
    
    for (const dept of depts) {
      if (qClean.includes(dept.toLowerCase())) return dept;
    }
    return null;
  }
})();
