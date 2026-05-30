// Simulator Engine for English Innovation Lab 2026
document.addEventListener('DOMContentLoaded', () => {
  setupListeningAudioSim();
  setupSpeakingSimulator();
  setupWorkspaceExporters();
  setupTeacherDashboard();
});

// 0. Listening Lab Audio Mockup Simulator
function setupListeningAudioSim() {
  const playBtn = document.getElementById('listening-play-btn');
  const progressBar = document.getElementById('audio-progress-bar');
  const progressFill = document.getElementById('audio-progress-fill');
  const currentTimeText = document.getElementById('audio-current-time');
  
  let isPlaying = false;
  let playInterval = null;
  let currentSeconds = 0;
  const totalSeconds = 72; // 1:12

  playBtn.addEventListener('click', () => {
    if (!isPlaying) {
      isPlaying = true;
      playBtn.innerHTML = '<i class="fa-solid fa-pause"></i>';
      window.appEngine.showNotification("Reproduciendo audio descriptivo (El Cañón del Colca)...", "info");
      
      playInterval = setInterval(() => {
        currentSeconds++;
        if (currentSeconds > totalSeconds) {
          clearInterval(playInterval);
          isPlaying = false;
          playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
          currentSeconds = 0;
          progressFill.style.width = '0%';
          currentTimeText.textContent = '0:00';
          window.appEngine.showNotification("Audio del Colca Canyon finalizado.", "success");
        } else {
          const progressPercentage = (currentSeconds / totalSeconds) * 100;
          progressFill.style.width = `${progressPercentage}%`;
          
          const m = Math.floor(currentSeconds / 60);
          const s = (currentSeconds % 60).toString().padStart(2, '0');
          currentTimeText.textContent = `${m}:${s}`;
        }
      }, 1000);
      
    } else {
      isPlaying = false;
      playBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
      clearInterval(playInterval);
    }
  });

  progressBar.addEventListener('click', (e) => {
    const rect = progressBar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const width = rect.width;
    const clickPercentage = clickX / width;
    
    currentSeconds = Math.floor(clickPercentage * totalSeconds);
    progressFill.style.width = `${clickPercentage * 100}%`;
    
    const m = Math.floor(currentSeconds / 60);
    const s = (currentSeconds % 60).toString().padStart(2, '0');
    currentTimeText.textContent = `${m}:${s}`;
    
    window.appEngine.showNotification(`Audio adelantado a ${m}:${s}`, "info");
  });
}

// 1. Speaking Lab Shadowing Recorder Simulator
function setupSpeakingSimulator() {
  const listenModelBtn = document.getElementById('speaking-listen-model-btn');
  const micBtn = document.getElementById('speaking-mic-btn');
  const instructionText = document.getElementById('speaking-instruction-text');
  const audioPlayerMock = document.getElementById('speaking-audio-player-mock');
  const playRecBtn = document.getElementById('speaking-play-rec-btn');
  const scoresPanel = document.getElementById('speaking-scores-panel');
  
  let isRecording = false;
  let recordingTimeout = null;
  let simulatedAudio = null;

  // Beep or play voice model prompt
  listenModelBtn.addEventListener('click', () => {
    window.appEngine.showNotification("Reproduciendo pronunciación nativa de referencia...", "info");
    
    // Simulate playing audio
    listenModelBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Escuchando...';
    listenModelBtn.disabled = true;
    setTimeout(() => {
      listenModelBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i> Escuchar Pronunciación Modelo';
      listenModelBtn.disabled = false;
    }, 2500);
  });

  micBtn.addEventListener('click', () => {
    if (!isRecording) {
      // Start Recording Simulation
      isRecording = true;
      micBtn.classList.add('recording');
      instructionText.textContent = "Grabando... Habla ahora imitando el modelo.";
      audioPlayerMock.style.display = "none";
      scoresPanel.style.display = "none";
      
      // Auto-stop recording after 4 seconds
      recordingTimeout = setTimeout(() => {
        stopRecordingSimulation();
      }, 4000);
      
    } else {
      // Stop manually
      clearTimeout(recordingTimeout);
      stopRecordingSimulation();
    }
  });

  function stopRecordingSimulation() {
    isRecording = false;
    micBtn.classList.remove('recording');
    instructionText.textContent = "Grabación de voz guardada localmente en la memoria AIP.";
    
    // Show playback controls
    audioPlayerMock.style.display = "flex";
    
    // Calculate simulated AI scores
    const pronScore = Math.floor(Math.random() * 16) + 80; // 80 - 95
    const fluScore = Math.floor(Math.random() * 21) + 75;  // 75 - 95
    const intScore = Math.floor(Math.random() * 16) + 80;  // 80 - 95
    
    // Save to App State
    const appState = window.appEngine.appState;
    appState.speaking.done = true;
    appState.speaking.recorded = true;
    appState.speaking.scores = { pron: pronScore, flu: fluScore, int: intScore };
    
    window.appEngine.saveStateToCache();
    window.appEngine.updateProgressUI();
    
    // Queue synchronized data
    window.appEngine.queueForSync('Speaking Lab', 'pronunciation-test', {
      scores: appState.speaking.scores,
      promptText: document.getElementById('speaking-text-prompt').textContent
    });

    // Reveal and animate score bars
    scoresPanel.style.display = "block";
    setTimeout(() => {
      animateScoreBar('score-pron-fill', 'score-pron-val', pronScore);
      animateScoreBar('score-flu-fill', 'score-flu-val', fluScore);
      animateScoreBar('score-int-fill', 'score-int-val', intScore);
    }, 100);
  }

  function animateScoreBar(barId, valId, targetVal) {
    const bar = document.getElementById(barId);
    const valText = document.getElementById(valId);
    
    bar.style.width = '0%';
    
    let currentVal = 0;
    const interval = setInterval(() => {
      if (currentVal >= targetVal) {
        clearInterval(interval);
        bar.style.width = targetVal + '%';
        valText.textContent = targetVal + '%';
      } else {
        currentVal += 2;
        if (currentVal > targetVal) currentVal = targetVal;
        bar.style.width = currentVal + '%';
        valText.textContent = currentVal + '%';
      }
    }, 15);
  }

  playRecBtn.addEventListener('click', () => {
    playRecBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
    playRecBtn.disabled = true;
    
    setTimeout(() => {
      playRecBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
      playRecBtn.disabled = false;
      window.appEngine.showNotification("Reproduciendo tu muestra guardada en caché local.", "success");
    }, 4000);
  });
  
  // Restore scores if already done
  const appState = window.appEngine.appState;
  if (appState.speaking.done && appState.speaking.scores.pron > 0) {
    audioPlayerMock.style.display = "flex";
    scoresPanel.style.display = "block";
    instructionText.textContent = "Última muestra guardada.";
    
    // Trigger animations with cached scores
    setTimeout(() => {
      animateScoreBar('score-pron-fill', 'score-pron-val', appState.speaking.scores.pron);
      animateScoreBar('score-flu-fill', 'score-flu-val', appState.speaking.scores.flu);
      animateScoreBar('score-int-fill', 'score-int-val', appState.speaking.scores.int);
    }, 200);
  }
}

// 2. Google Workspace Offline Exporters (Clipboard copy buffers)
function setupWorkspaceExporters() {
  const exportDocBtn = document.getElementById('writing-export-doc-btn');
  const exportSlideBtn = document.getElementById('speaking-export-slide-btn');
  
  exportDocBtn.addEventListener('click', () => {
    const appState = window.appEngine.appState;
    const text = appState.writing.text;
    
    if (!text.trim()) {
      window.appEngine.showNotification("Por favor, redacta tu carta en el editor antes de copiarla.", "warning");
      return;
    }
    
    const formattedDoc = `
INFORME DE REDACCIÓN - ENGLISH INNOVATION LAB 2026
==================================================
Estudiante: ${appState.studentMeta.name}
Institución: ${appState.studentMeta.school}
Grado y Sec: ${appState.studentMeta.grade}
Habilidad: Writing Workshop (English Letters)
Fecha de creación local: ${appState.writing.lastSaved ? new Date(appState.writing.lastSaved).toLocaleString() : new Date().toLocaleString()}
==================================================

BORRADOR REDACTADO (Para pegar en Google Docs Offline):
--------------------------------------------------
${text}
--------------------------------------------------

INSTRUCCIONES DE ENTREGA:
1. Abre tu Google Drive (habilitado sin conexión).
2. Crea un nuevo Documento de Google titulado "Carta Turística - ${appState.studentMeta.name}".
3. Pega este texto (Ctrl + V).
4. Cuando el AIP tenga conexión a internet, el archivo se sincronizará automáticamente en la carpeta de Classroom de tu profesor.
`;
    
    copyToClipboard(formattedDoc, "Plantilla para Google Docs copiada al portapapeles. ¡Listo para trabajar offline!");
  });

  exportSlideBtn.addEventListener('click', () => {
    const appState = window.appEngine.appState;
    const pronStr = appState.speaking.done ? `Accuracy: ${appState.speaking.scores.pron}%` : "No practicado";
    
    const formattedSlide = `
PLANTILLA DE EXPOSICIÓN ORAL - GOOGLE SLIDES (AIP 2026)
==================================================
Estudiante: ${appState.studentMeta.name}
Colegio: ${appState.studentMeta.school}
Grado y Sec: ${appState.studentMeta.grade}
Actividad: Shadowing Arequipa's Sillar Architecture
Registro de práctica: ${pronStr}
==================================================

ESTRUCTURA DE DIAPOSITIVAS RECOMENDADA:
--------------------------------------------------
[DIAPOSITIVA 1: PORTADA]
- Título: The Sillar Architecture of Arequipa
- Presentador: ${appState.studentMeta.name}
- Institución: ${appState.studentMeta.school}

[DIAPOSITIVA 2: INTRODUCCIÓN]
- ¿Qué es el Sillar?: White volcanic stone (ignimbrita).
- Ubicación de canteras: Añashuayco (Arequipa).
- Frase practicada: "Sillar is a white volcanic stone used to build Arequipa's historic buildings, earning it the name 'The White City'."

[DIAPOSITIVA 3: EDIFICIOS HISTÓRICOS]
- La Catedral de Arequipa (Plaza de Armas).
- El Monasterio de Santa Catalina (ciudadela histórica).
- La Iglesia de la Compañía de Jesús.

[DIAPOSITIVA 4: CONCLUSIÓN Y TURISMO]
- Importancia: Declaración como Patrimonio Cultural de la Humanidad.
- Mensaje final: Welcome tourists to enjoy the White City!
--------------------------------------------------

Instrucciones:
1. Abre Google Slides en modo sin conexión.
2. Crea una nueva presentación y usa este bosquejo copiado como guía.
`;

    copyToClipboard(formattedSlide, "Estructura para Google Slides copiada. Diseña tus diapositivas offline.");
  });

  function copyToClipboard(text, successMsg) {
    navigator.clipboard.writeText(text).then(() => {
      window.appEngine.showNotification(successMsg, "success");
    }).catch(err => {
      console.error('Error al copiar al portapapeles: ', err);
      // Fallback alert
      alert(text);
    });
  }
}

// 3. Teacher AIP Dashboard 30-Student Monitoring Console
const classroomStudents = [];

function setupTeacherDashboard() {
  const exportSheetBtn = document.getElementById('teacher-export-sheet-btn');
  const resetClassBtn = document.getElementById('teacher-reset-class-btn');
  
  generateClassroomData();
  
  exportSheetBtn.addEventListener('click', () => {
    exportConsolidatedToCSV();
  });
  
  resetClassBtn.addEventListener('click', () => {
    generateClassroomData();
    renderStudentGrid();
    window.appEngine.showNotification("Avances de los 30 alumnos re-simulados en la red local.", "info");
  });
}

function generateClassroomData() {
  const names = [
    "Sofía Mamani", "Carlos Condori", "Mateo Quispe", "Lucía Begazo", "Diego Huamán", 
    "Camila Flores", "Santiago Apaza", "Valentina Cáceres", "Sebastián Pinto", "Isabella Málaga",
    "Alejandro Delgado", "Mariana Talavera", "Joaquín Valdivia", "Andrea Guillén", "Nicolás Zegarra",
    "Gabriela Portilla", "Daniel Vizcarra", "Flavia Medina", "Matías Bedregal", "Valeria Arispe",
    "Felipe Miranda", "Daniela Ballón", "Emilio Zevallos", "Camila Corrales", "Samuel Pacheco",
    "Adriana Núñez", "Lucas Gámez", "Paula Revilla", "Rodrigo Benavente", "Juan Pérez" // 30th is current user
  ];
  
  classroomStudents.length = 0; // Empty array
  
  names.forEach((name, idx) => {
    const isCurrentUser = name === "Juan Pérez";
    
    // Random status
    const isSynced = isCurrentUser ? false : Math.random() > 0.4;
    const lDone = isCurrentUser ? false : Math.random() > 0.3;
    const sDone = isCurrentUser ? false : Math.random() > 0.4;
    const rDone = isCurrentUser ? false : Math.random() > 0.3;
    const wDone = isCurrentUser ? false : Math.random() > 0.5;
    
    const scoreSum = (lDone ? (Math.floor(Math.random()*2)+2) : 0) * 33.3 + // listening score 2-3
                     (sDone ? (Math.floor(Math.random()*15)+80) : 0) +     // speaking score 80-95
                     (rDone ? (Math.floor(Math.random()*15)+80) : 0) +     // reading notes score
                     (wDone ? (Math.floor(Math.random()*20)+75) : 0);      // writing draft score
                     
    const activeSkillsCount = (lDone?1:0) + (sDone?1:0) + (rDone?1:0) + (wDone?1:0);
    const scoreAvg = activeSkillsCount > 0 ? Math.round(scoreSum / activeSkillsCount) : 0;

    classroomStudents.push({
      id: idx + 1,
      name: name,
      isCurrentUser: isCurrentUser,
      synced: isSynced,
      progress: [lDone, sDone, rDone, wDone], // Listening, Speaking, Reading, Writing
      average: scoreAvg,
      pendingQueue: isSynced ? 0 : Math.floor(Math.random() * 4) + 1
    });
  });
}

function renderStudentGrid() {
  const gridContainer = document.getElementById('teacher-students-grid');
  if (!gridContainer) return;
  
  gridContainer.innerHTML = '';
  
  let syncedCount = 0;
  let pendingCount = 0;
  
  // Sync the current user's actual live data with the 30th slot
  const appState = window.appEngine.appState;
  const userNode = classroomStudents.find(s => s.isCurrentUser);
  if (userNode) {
    // Override userNode with active appState values
    userNode.name = appState.studentMeta.name;
    userNode.synced = (appState.syncQueue.length === 0 && (appState.listening.done || appState.speaking.done || appState.reading.notes.length > 0 || appState.writing.done));
    userNode.progress = [
      appState.listening.done,
      appState.speaking.done,
      appState.reading.notes.length > 0,
      appState.writing.done
    ];
    userNode.pendingQueue = appState.syncQueue.length;
    
    let userSum = 0;
    let userActive = 0;
    if (appState.listening.done) { userSum += (appState.listening.score / 3) * 100; userActive++; }
    if (appState.speaking.done) { userSum += (appState.speaking.scores.pron + appState.speaking.scores.flu + appState.speaking.scores.int) / 3; userActive++; }
    if (appState.reading.notes.length > 0) { userSum += 90; userActive++; }
    if (appState.writing.done) { userSum += 85; userActive++; }
    
    userNode.average = userActive > 0 ? Math.round(userSum / userActive) : 0;
  }
  
  classroomStudents.forEach(student => {
    if (student.synced) syncedCount++;
    else pendingCount++;
    
    const node = document.createElement('div');
    node.className = `student-node ${student.synced ? 'synced' : 'unsynced'}`;
    if (student.isCurrentUser) {
      node.style.border = '2px solid var(--primary)';
      node.title = "Tu Estudiante en este equipo";
    }
    
    const initials = student.name.split(' ').map(n => n[0]).join('');
    
    node.innerHTML = `
      <div class="student-avatar">${initials}</div>
      <div class="student-name" style="${student.isCurrentUser ? 'color: var(--primary); font-weight:700;' : ''}">${student.name}</div>
      <div class="student-sync-badge ${student.synced ? 'synced' : 'unsynced'}">
        ${student.synced ? 'Sincronizado' : `Pend: ${student.pendingQueue}`}
      </div>
      <div class="student-progress-dots">
        <span class="progress-dot ${student.progress[0] ? 'active' : ''}" title="Listening"></span>
        <span class="progress-dot ${student.progress[1] ? 'active' : ''}" title="Speaking"></span>
        <span class="progress-dot ${student.progress[2] ? 'active' : ''}" title="Reading"></span>
        <span class="progress-dot ${student.progress[3] ? 'active' : ''}" title="Writing"></span>
      </div>
      <div style="font-size:0.65rem; color:var(--text-muted); font-weight:700; margin-top:2px;">
        Avg: ${student.average}%
      </div>
    `;
    
    gridContainer.appendChild(node);
  });
  
  // Update class counters
  document.getElementById('class-synced').textContent = syncedCount;
  document.getElementById('class-pending').textContent = pendingCount;
}

// Merge user sync queue entries into student grids
function syncStudentData(syncItems) {
  const appState = window.appEngine.appState;
  const userNode = classroomStudents.find(s => s.isCurrentUser);
  if (userNode) {
    userNode.synced = true;
    userNode.pendingQueue = 0;
    userNode.name = appState.studentMeta.name;
    userNode.progress = [
      appState.listening.done,
      appState.speaking.done,
      appState.reading.notes.length > 0,
      appState.writing.done
    ];
  }
  renderStudentGrid();
}

function exportConsolidatedToCSV() {
  let csv = "ID,Estudiante,Sincronizado,Listening,Speaking,Reading,Writing,Promedio_Calificacion,Archivos_Cachados\n";
  
  classroomStudents.forEach(s => {
    csv += `${s.id},"${s.name}",${s.synced ? 'SI' : 'NO'},${s.progress[0] ? 'OK' : '-'},${s.progress[1] ? 'OK' : '-'},${s.progress[2] ? 'OK' : '-'},${s.progress[3] ? 'OK' : '-'},${s.average}%,${s.pendingQueue}\n`;
  });
  
  // Download file trigger
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `consolidado_aip_${window.appEngine.appState.studentMeta.school.replace(/[^a-zA-Z0-9]/g, "_")}_2026.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  window.appEngine.showNotification("Archivo consolidado .CSV generado y descargado para Google Sheets.", "success");
}

// Export for sync trigger inside app.js
window.simulationEngine = {
  renderStudentGrid,
  syncStudentData
};
