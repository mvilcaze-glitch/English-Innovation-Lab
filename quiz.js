// Listening & Reading Quiz Interactive Control
document.addEventListener('DOMContentLoaded', () => {
  setupListeningQuiz();
  setupReadingHighlights();
  setupWritingAutosave();
  
  // Initial load of reading notes list
  renderNotesList();
});

// 1. Listening Lab Quiz Logic
function setupListeningQuiz() {
  const optionItems = document.querySelectorAll('#tab-listening .option-item');
  const submitBtn = document.getElementById('listening-submit-btn');
  const answers = { 1: null, 2: null, 3: null };

  optionItems.forEach(item => {
    item.addEventListener('click', () => {
      const questionNum = item.parentElement.getAttribute('data-question');
      
      // Unselect other options in this question group
      const sisterOptions = item.parentElement.querySelectorAll('.option-item');
      sisterOptions.forEach(opt => opt.classList.remove('selected'));
      
      // Select this option
      item.classList.add('selected');
      answers[questionNum] = item.getAttribute('data-value');
    });
  });

  submitBtn.addEventListener('click', () => {
    // Validate that all questions are answered
    if (!answers[1] || !answers[2] || !answers[3]) {
      window.appEngine.showNotification("Por favor, responde todas las preguntas del cuestionario.", "warning");
      return;
    }

    // Answers key: 1 -> C (Arequipa), 2 -> B (Condor), 3 -> A (Incas and Collaguas)
    const correctAnswers = { 1: 'C', 2: 'B', 3: 'A' };
    let score = 0;

    for (let key in correctAnswers) {
      if (answers[key] === correctAnswers[key]) {
        score++;
      }
    }

    // Save to State
    const appState = window.appEngine.appState;
    appState.listening.done = true;
    appState.listening.score = score;
    appState.listening.answers = [answers[1], answers[2], answers[3]];

    // Render Quiz Feedback
    const resultOverlay = document.getElementById('listening-quiz-result');
    const scoreText = document.getElementById('listening-score-text');
    scoreText.textContent = `Puntuación: ${score}/3 aciertos`;
    resultOverlay.style.display = "flex";

    if (score === 3) {
      resultOverlay.style.backgroundColor = "var(--success-light)";
      resultOverlay.style.borderColor = "var(--success)";
      resultOverlay.style.color = "var(--success)";
    } else {
      resultOverlay.style.backgroundColor = "var(--warning-light)";
      resultOverlay.style.borderColor = "var(--warning)";
      resultOverlay.style.color = "var(--warning)";
    }

    // Save cache and queue sync
    window.appEngine.saveStateToCache();
    window.appEngine.queueForSync('Listening Lab', 'quiz-submission', {
      studentAnswers: appState.listening.answers,
      score: score,
      maxScore: 3
    });
    window.appEngine.updateProgressUI();
  });

  // Restore previous answers if completed
  const appState = window.appEngine.appState;
  if (appState.listening.done) {
    const listAnswers = appState.listening.answers;
    if (listAnswers && listAnswers.length === 3) {
      for (let i = 1; i <= 3; i++) {
        const value = listAnswers[i - 1];
        answers[i] = value;
        const selector = `#tab-listening .options-list[data-question="${i}"] .option-item[data-value="${value}"]`;
        const item = document.querySelector(selector);
        if (item) item.classList.add('selected');
      }
      
      const resultOverlay = document.getElementById('listening-quiz-result');
      const scoreText = document.getElementById('listening-score-text');
      scoreText.textContent = `Puntuación: ${appState.listening.score}/3 aciertos`;
      resultOverlay.style.display = "flex";
    }
  }
}

// 2. Reading Hub Highlighter & Notes List
let activeHighlightColor = 'yellow'; // default

function setupReadingHighlights() {
  const colorBtns = document.querySelectorAll('.highlight-select-btn');
  const addNoteBtn = document.getElementById('add-annotation-btn');
  const annotationInput = document.getElementById('annotation-input');
  
  colorBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      colorBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeHighlightColor = btn.getAttribute('data-color');
    });
  });

  addNoteBtn.addEventListener('click', () => {
    const noteText = annotationInput.value.trim();
    if (!noteText) {
      window.appEngine.showNotification("Escribe un comentario o análisis en la casilla antes de guardar.", "warning");
      return;
    }

    // Capture browser selection or default to keyword
    let selectedQuote = window.getSelection().toString().trim();
    let selectedWord = "General Context";

    if (!selectedQuote) {
      // Fallback: look up what word was clicked last in the dictionary helper
      const glossaryWord = document.querySelector('#quick-glossary-content h4');
      if (glossaryWord) {
        selectedWord = glossaryWord.firstChild.textContent.trim();
        selectedQuote = `Focalizado en la palabra clave: ${selectedWord}`;
      } else {
        selectedQuote = "Apunte sobre Juanita: La Momia de Ampato";
      }
    } else {
      if (selectedQuote.length > 80) {
        selectedQuote = selectedQuote.substr(0, 80) + "...";
      }
      // Apply mock highlights wrapper to selection (Visual effect in wireframe)
      const selection = window.getSelection();
      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        span.className = `read-highlight-${activeHighlightColor}`;
        range.surroundContents(span);
        selection.removeAllRanges();
      }
    }

    // Add note to state
    const appState = window.appEngine.appState;
    const newNote = {
      id: Date.now(),
      word: selectedWord,
      quote: `"...${selectedQuote}..."`,
      note: noteText,
      color: activeHighlightColor
    };

    appState.reading.notes.unshift(newNote); // Add to beginning of array
    appState.reading.done = true;

    // Save and render
    window.appEngine.saveStateToCache();
    renderNotesList();
    window.appEngine.updateProgressUI();
    
    // Reset inputs
    annotationInput.value = '';
    window.appEngine.showNotification("Anotación guardada en tu cuaderno de notas local.", "success");
    
    // Sync update
    window.appEngine.queueForSync('Reading Hub', 'new-annotation', newNote);
  });
}

function renderNotesList() {
  const container = document.getElementById('notes-list-container');
  if (!container) return;

  const appState = window.appEngine.appState;
  
  if (appState.reading.notes.length === 0) {
    container.innerHTML = `
      <p style="font-size:0.8rem; color:var(--text-muted); font-style:italic; text-align:center; padding:12px;">
        No hay apuntes. Resalta un fragmento del texto y haz clic en "Añadir Nota".
      </p>
    `;
    return;
  }

  container.innerHTML = '';
  appState.reading.notes.forEach(note => {
    const item = document.createElement('div');
    item.className = 'annotation-item';
    
    // Map HSL border colors based on highlighter color
    let borderColor = '#fde047'; // yellow
    let badgeText = 'Idea Principal';
    
    if (note.color === 'blue') { borderColor = '#93c5fd'; badgeText = 'Vocabulario'; }
    else if (note.color === 'green') { borderColor = '#86efac'; badgeText = 'Duda / Pregunta'; }
    
    item.style.borderLeft = `3px solid ${borderColor}`;
    
    item.innerHTML = `
      <div class="annotation-meta">
        <span>${note.word} - <strong>${badgeText}</strong></span>
        <span><i class="fa-solid fa-trash tooltip-close delete-note-btn" data-id="${note.id}"></i></span>
      </div>
      <p class="annotation-quote">${note.quote}</p>
      <p style="font-size: 0.8rem; font-weight: 500; color:var(--text-main);">${note.note}</p>
    `;
    
    container.appendChild(item);
  });

  // Attach delete handlers
  const deleteBtns = container.querySelectorAll('.delete-note-btn');
  deleteBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const noteId = parseInt(btn.getAttribute('data-id'));
      deleteNote(noteId);
    });
  });
}

function deleteNote(id) {
  const appState = window.appEngine.appState;
  appState.reading.notes = appState.reading.notes.filter(note => note.id !== id);
  
  if (appState.reading.notes.length === 0) {
    appState.reading.done = false;
  }
  
  window.appEngine.saveStateToCache();
  renderNotesList();
  window.appEngine.updateProgressUI();
  window.appEngine.showNotification("Nota eliminada de la memoria local.", "info");
}

// 3. Writing Workshop Autosaver
function setupWritingAutosave() {
  const editor = document.getElementById('writing-editor');
  const saveBtn = document.getElementById('writing-save-btn');
  let autosaveTimeout = null;

  if (!editor) return;

  editor.addEventListener('input', () => {
    // Show typing status
    const statusText = document.getElementById('writing-autosave-text');
    statusText.innerHTML = '<i class="fa-solid fa-spinner fa-spin" style="color:var(--primary);"></i> Escribiendo borrador...';
    
    // Clear previous timeout and debounce save by 1.5s
    clearTimeout(autosaveTimeout);
    autosaveTimeout = setTimeout(() => {
      saveWritingDraft(false);
    }, 1500);
  });

  saveBtn.addEventListener('click', () => {
    saveWritingDraft(true);
  });
}

function saveWritingDraft(isManualSubmit = false) {
  const editor = document.getElementById('writing-editor');
  const text = editor.value;
  const appState = window.appEngine.appState;
  
  appState.writing.text = text;
  appState.writing.lastSaved = Date.now();
  
  if (isManualSubmit) {
    appState.writing.done = text.trim().length > 10;
  }
  
  window.appEngine.saveStateToCache();
  window.appEngine.updateProgressUI();
  
  const statusText = document.getElementById('writing-autosave-text');
  const timeStr = window.appEngine.formatTime(new Date(appState.writing.lastSaved));
  statusText.innerHTML = `<i class="fa-solid fa-floppy-disk" style="color:var(--success)"></i> Autoguardado: ${timeStr}`;
  
  if (isManualSubmit) {
    if (text.trim().length < 10) {
      window.appEngine.showNotification("Tu ensayo es demasiado corto. Escribe un poco más antes de guardar.", "warning");
    } else {
      window.appEngine.showNotification("Ensayo guardado y listo para sincronizar a Google Docs.", "success");
      window.appEngine.queueForSync('Writing Workshop', 'essay-draft', { text: text });
    }
  }
}
