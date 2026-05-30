// Global App State
let appState = {
  isOnline: true,
  theme: 'light',
  studentMeta: {
    name: 'Juan Pérez',
    school: 'IE. Independencia',
    grade: '5° A'
  },
  listening: {
    done: false,
    score: 0,
    answers: []
  },
  speaking: {
    done: false,
    recorded: false,
    duration: '0:04',
    scores: { pron: 0, flu: 0, int: 0 }
  },
  reading: {
    done: false,
    notes: [
      {
        id: 1,
        word: "Juanita",
        quote: "...Her body was preserved in ice for more than five hundred years...",
        note: "¡Increíble la conservación natural!",
        color: "yellow"
      }
    ]
  },
  writing: {
    done: false,
    text: '',
    lastSaved: null
  },
  syncQueue: []
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  loadStateFromCache();
  setupNavigation();
  setupMetadataHandlers();
  setupNetworkHandlers();
  setupTooltipHandlers();
  updateProgressUI();
});

// 1. Theme Configuration
function initTheme() {
  const savedTheme = localStorage.getItem('lab-theme') || 'light';
  setTheme(savedTheme);
  
  const themeToggle = document.getElementById('theme-toggle');
  themeToggle.addEventListener('click', () => {
    const currentTheme = document.body.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
  });
}

function setTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  appState.theme = theme;
  localStorage.setItem('lab-theme', theme);
  
  const themeToggleBtn = document.getElementById('theme-toggle');
  if (theme === 'dark') {
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i> <span>Modo Claro</span>';
  } else {
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i> <span>Modo Oscuro</span>';
  }
}

// 2. Navigation Routing
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const tabContents = document.querySelectorAll('.tab-content');
  
  function switchTab(tabId) {
    // Update active navigation item
    navItems.forEach(item => {
      if (item.getAttribute('data-tab') === tabId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Toggle active tab content
    tabContents.forEach(content => {
      if (content.id === `tab-${tabId}`) {
        content.classList.add('active');
        // Trigger simulation rendering if needed
        if (tabId === 'teacher' && window.simulationEngine) {
          window.simulationEngine.renderStudentGrid();
        }
      } else {
        content.classList.remove('active');
      }
    });

    // Close tooltip if open
    hideTooltip();
    
    // Scroll view back to top
    document.querySelector('.content-window').scrollTop = 0;
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const tabId = item.getAttribute('data-tab');
      switchTab(tabId);
    });
  });

  // Enable navigation click for Dashboard cards
  const skillCards = document.querySelectorAll('.skill-card');
  skillCards.forEach(card => {
    card.addEventListener('click', () => {
      const tabId = card.getAttribute('data-target-tab');
      switchTab(tabId);
    });
  });
}

// 3. Metadata Handler (Auto-Save School Context)
function setupMetadataHandlers() {
  const nameInput = document.getElementById('student-name');
  const schoolInput = document.getElementById('school-name');
  const gradeInput = document.getElementById('grade-section');
  
  const updateBadge = () => {
    appState.studentMeta.name = nameInput.value || 'Estudiante';
    appState.studentMeta.school = schoolInput.value || 'IE. Institución';
    appState.studentMeta.grade = gradeInput.value || 'Grado/Sec';
    
    document.getElementById('badge-school-name').textContent = appState.studentMeta.school;
    document.getElementById('badge-student-meta').textContent = `${appState.studentMeta.name} - ${appState.studentMeta.grade}`;
    
    saveStateToCache();
  };

  nameInput.addEventListener('input', updateBadge);
  schoolInput.addEventListener('input', updateBadge);
  gradeInput.addEventListener('input', updateBadge);
}

// 4. Network and Sync Simulation
function setupNetworkHandlers() {
  const netToggle = document.getElementById('network-toggle');
  const syncBadge = document.getElementById('sync-status-badge');
  const networkIcon = document.getElementById('network-icon');
  const syncBtn = document.getElementById('sync-now-btn');

  const updateNetworkUI = () => {
    appState.isOnline = netToggle.checked;
    
    if (appState.isOnline) {
      syncBadge.className = "sync-badge online";
      syncBadge.querySelector('span').textContent = "En Línea";
      syncBadge.querySelector('i').className = "fa-solid fa-circle-check";
      networkIcon.style.color = "var(--success)";
      networkIcon.className = "fa-solid fa-wifi";
    } else {
      syncBadge.className = "sync-badge offline";
      syncBadge.querySelector('span').textContent = "Sin Conexión";
      syncBadge.querySelector('i').className = "fa-solid fa-circle-exclamation";
      networkIcon.style.color = "var(--warning)";
      networkIcon.className = "fa-solid fa-wifi-slash";
    }
    
    updateQueueBadge();
    saveStateToCache();
  };

  netToggle.addEventListener('change', updateNetworkUI);
  
  // Initialize sync button click
  syncBtn.addEventListener('click', () => {
    triggerSynchronization();
  });
}

function updateQueueBadge() {
  const queueBadge = document.getElementById('sync-queue-badge');
  const queueCountSpan = document.getElementById('queue-count');
  
  const queueLen = appState.syncQueue.length;
  queueCountSpan.textContent = queueLen;
  
  if (queueLen > 0) {
    queueBadge.style.display = "flex";
  } else {
    queueBadge.style.display = "none";
  }
}

function queueForSync(moduleName, activityType, payload) {
  // Add item to synchronization queue
  appState.syncQueue.push({
    id: Date.now() + Math.random().toString(36).substr(2, 5),
    module: moduleName,
    type: activityType,
    data: payload,
    student: appState.studentMeta.name,
    timestamp: new Date().toISOString()
  });
  
  updateQueueBadge();
  saveStateToCache();
  
  // If online, auto sync immediately
  if (appState.isOnline) {
    triggerSynchronization();
  } else {
    showNotification(`Guardado en caché local (${moduleName}). Pendiente por sincronizar.`, 'warning');
  }
}

function triggerSynchronization() {
  const syncBtn = document.getElementById('sync-now-btn');
  const icon = syncBtn.querySelector('i');
  
  if (!appState.isOnline) {
    showNotification("No se puede sincronizar. Reestablece la conexión de red primero.", "danger");
    return;
  }
  
  if (appState.syncQueue.length === 0) {
    showNotification("Todos los avances están al día. No hay elementos pendientes.", "success");
    return;
  }
  
  icon.classList.add('spin');
  syncBtn.disabled = true;
  
  // Simulate delay for sync uploads
  setTimeout(() => {
    // If simulation engine exists, merge our sync items into the teacher class progress
    if (window.simulationEngine) {
      window.simulationEngine.syncStudentData(appState.syncQueue);
    }
    
    appState.syncQueue = [];
    updateQueueBadge();
    saveStateToCache();
    
    icon.classList.remove('spin');
    syncBtn.disabled = false;
    
    showNotification("Sincronización completada con Google Workspace central escolar.", "success");
  }, 1500);
}

// 5. Interactive Tooltip Dictionary Trigger
function setupTooltipHandlers() {
  const tooltipModal = document.getElementById('word-tooltip-modal');
  const closeBtn = document.getElementById('tooltip-close-btn');
  
  closeBtn.addEventListener('click', hideTooltip);
  
  // Delegate event listener to body for dynamic items
  document.body.addEventListener('click', (e) => {
    if (e.target.classList.contains('vocab-word')) {
      e.stopPropagation();
      showTooltip(e.target);
    } else if (!tooltipModal.contains(e.target)) {
      hideTooltip();
    }
  });
}

function showTooltip(element) {
  const tooltipModal = document.getElementById('word-tooltip-modal');
  const word = element.getAttribute('data-word');
  const ipa = element.getAttribute('data-ipa');
  const meaning = element.getAttribute('data-meaning');
  const example = element.getAttribute('data-example');
  
  document.getElementById('tooltip-word').textContent = word;
  document.getElementById('tooltip-ipa').textContent = ipa;
  document.getElementById('tooltip-meaning').textContent = meaning;
  document.getElementById('tooltip-example').textContent = example;
  
  // Show in reading glossary helper too, if reading tab is visible
  const glossaryHelper = document.getElementById('quick-glossary-content');
  if (glossaryHelper) {
    glossaryHelper.innerHTML = `
      <h4 style="color:var(--primary); font-weight:700; font-size:1.1rem; display:flex; justify-content:space-between; margin-bottom:6px;">
        ${word} <span style="font-size:0.75rem; color:var(--text-muted); font-style:italic;">${ipa}</span>
      </h4>
      <p style="font-size:0.85rem; font-weight:500; color:var(--text-main); margin-bottom:4px;">Significado:</p>
      <p style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:8px;">${meaning}</p>
      <p style="font-size:0.85rem; font-weight:500; color:var(--text-main); margin-bottom:4px;">Ejemplo:</p>
      <p style="font-size:0.8rem; color:var(--text-secondary); font-style:italic;">"${example}"</p>
    `;
  }
  
  // Position tooltip relative to viewport/element
  const rect = element.getBoundingClientRect();
  const top = rect.bottom + window.scrollY + 8;
  const left = Math.min(rect.left + window.scrollX, window.innerWidth - 300);
  
  tooltipModal.style.top = `${top}px`;
  tooltipModal.style.left = `${left}px`;
  tooltipModal.classList.add('active');
}

function hideTooltip() {
  const tooltipModal = document.getElementById('word-tooltip-modal');
  tooltipModal.classList.remove('active');
}

// 6. UI Helpers & Notifications
function showNotification(message, type = 'success') {
  // Check if there is an existing container, or create one
  let alertContainer = document.getElementById('custom-alert-container');
  if (!alertContainer) {
    alertContainer = document.createElement('div');
    alertContainer.id = 'custom-alert-container';
    alertContainer.style.position = 'fixed';
    alertContainer.style.bottom = '24px';
    alertContainer.style.right = '24px';
    alertContainer.style.zIndex = '9999';
    alertContainer.style.display = 'flex';
    alertContainer.style.flexDirection = 'column';
    alertContainer.style.gap = '8px';
    document.body.appendChild(alertContainer);
  }
  
  const alertEl = document.createElement('div');
  alertEl.style.padding = '12px 20px';
  alertEl.style.borderRadius = '8px';
  alertEl.style.fontSize = '0.85rem';
  alertEl.style.fontWeight = '600';
  alertEl.style.color = 'white';
  alertEl.style.boxShadow = '0 4px 12px rgba(0,0,0,0.15)';
  alertEl.style.display = 'flex';
  alertEl.style.alignItems = 'center';
  alertEl.style.gap = '8px';
  alertEl.style.animation = 'fadeIn 0.3s ease';
  
  let bg = 'var(--primary)';
  let iconClass = 'fa-circle-info';
  
  if (type === 'success') { bg = 'var(--success)'; iconClass = 'fa-circle-check'; }
  else if (type === 'warning') { bg = 'var(--warning)'; iconClass = 'fa-triangle-exclamation'; }
  else if (type === 'danger') { bg = 'var(--danger)'; iconClass = 'fa-circle-xmark'; }
  
  alertEl.style.backgroundColor = bg;
  alertEl.innerHTML = `<i class="fa-solid ${iconClass}"></i> <span>${message}</span>`;
  
  alertContainer.appendChild(alertEl);
  
  setTimeout(() => {
    alertEl.style.opacity = '0';
    alertEl.style.transition = 'opacity 0.5s ease';
    setTimeout(() => alertEl.remove(), 500);
  }, 4000);
}

// 7. Caching State Engines
function saveStateToCache() {
  localStorage.setItem('lab-state-2026', JSON.stringify(appState));
}

function loadStateFromCache() {
  const cached = localStorage.getItem('lab-state-2026');
  if (cached) {
    try {
      const parsed = JSON.parse(cached);
      appState = { ...appState, ...parsed };
    } catch (e) {
      console.error("Error loading cache state, resetting.", e);
    }
  }
  
  // Set UI input values based on loaded state
  document.getElementById('student-name').value = appState.studentMeta.name;
  document.getElementById('school-name').value = appState.studentMeta.school;
  document.getElementById('grade-section').value = appState.studentMeta.grade;
  
  document.getElementById('badge-school-name').textContent = appState.studentMeta.school;
  document.getElementById('badge-student-meta').textContent = `${appState.studentMeta.name} - ${appState.studentMeta.grade}`;
  
  document.getElementById('network-toggle').checked = appState.isOnline;
  
  // Restore writing drafts
  const editor = document.getElementById('writing-editor');
  if (editor && appState.writing.text) {
    editor.value = appState.writing.text;
    if (appState.writing.lastSaved) {
      document.getElementById('writing-autosave-text').textContent = `Autoguardado: ${formatTime(new Date(appState.writing.lastSaved))}`;
    }
  }
  
  updateQueueBadge();
}

function updateProgressUI() {
  // Update Listening Status Card
  const listFill = document.getElementById('progress-listening');
  const listTag = document.getElementById('status-listening');
  const listScoreText = document.getElementById('score-listening');
  if (appState.listening.done) {
    listFill.style.width = "100%";
    listTag.className = "skill-status-tag status-completed";
    listTag.textContent = "Completado";
    listScoreText.textContent = `Aciertos: ${appState.listening.score}/3`;
  } else {
    listFill.style.width = "0%";
    listTag.className = "skill-status-tag status-pending";
    listTag.textContent = "Pendiente";
    listScoreText.textContent = "Respuestas en caché: 0";
  }
  
  // Update Speaking Status Card
  const speakFill = document.getElementById('progress-speaking');
  const speakTag = document.getElementById('status-speaking');
  const speakScoreText = document.getElementById('score-speaking');
  if (appState.speaking.done) {
    speakFill.style.width = "100%";
    speakTag.className = "skill-status-tag status-completed";
    speakTag.textContent = "Completado";
    speakScoreText.textContent = `Score Promedio: ${Math.round((appState.speaking.scores.pron + appState.speaking.scores.flu + appState.speaking.scores.int) / 3)}%`;
  } else {
    speakFill.style.width = "0%";
    speakTag.className = "skill-status-tag status-pending";
    speakTag.textContent = "Pendiente";
    speakScoreText.textContent = "Audio guardado: No";
  }

  // Update Reading Status Card
  const readFill = document.getElementById('progress-reading');
  const readTag = document.getElementById('status-reading');
  const readScoreText = document.getElementById('score-reading');
  
  const notesCount = appState.reading.notes.length;
  if (notesCount > 0) {
    readFill.style.width = Math.min(notesCount * 25, 100) + "%";
    readTag.className = "skill-status-tag status-completed";
    readTag.textContent = "Completado";
    readScoreText.textContent = `Notas guardadas: ${notesCount}`;
  } else {
    readFill.style.width = "0%";
    readTag.className = "skill-status-tag status-pending";
    readTag.textContent = "Pendiente";
    readScoreText.textContent = "Notas guardadas: 0";
  }
  
  // Update Writing Status Card
  const writeFill = document.getElementById('progress-writing');
  const writeTag = document.getElementById('status-writing');
  const writeScoreText = document.getElementById('score-writing');
  if (appState.writing.done) {
    writeFill.style.width = "100%";
    writeTag.className = "skill-status-tag status-completed";
    writeTag.textContent = "Completado";
    writeScoreText.textContent = `Borrador listo para Docs`;
  } else {
    const textLen = appState.writing.text.trim().length;
    writeFill.style.width = Math.min((textLen / 200) * 100, 90) + "%";
    writeTag.className = "skill-status-tag status-pending";
    writeTag.textContent = "Borrador";
    writeScoreText.textContent = textLen > 0 ? `${textLen} caracteres guardados` : "Sin borrador redactado";
  }
}

function formatTime(date) {
  const h = date.getHours().toString().padStart(2, '0');
  const m = date.getMinutes().toString().padStart(2, '0');
  const s = date.getSeconds().toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

// Export references for other scripts
window.appEngine = {
  appState,
  saveStateToCache,
  updateProgressUI,
  queueForSync,
  showNotification,
  formatTime
};
