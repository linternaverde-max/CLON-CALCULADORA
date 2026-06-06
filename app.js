// Elementos del DOM
const expressionDisplay = document.getElementById('expression-display');
const inputDisplay = document.getElementById('input-display');
const historyList = document.getElementById('history-list');
const btnClearHistory = document.getElementById('btn-clear-history');
const btnToggleHistoryMobile = document.getElementById('btn-toggle-history-mobile');
const historyPanel = document.getElementById('history-panel');
const keypad = document.querySelector('.keypad');

// Estado de la calculadora
let currentValue = '0';
let previousValue = null;
let activeOperation = null;
let shouldResetScreen = false;
let history = [];

// Símbolos para mostrar al usuario en la expresión superior
const opSymbols = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷'
};

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', () => {
  loadHistoryFromStorage();
  setupKeypadListeners();
  setupKeyboardListeners();
  setupHistoryListeners();
});

// Configurar los manejadores de eventos del teclado físico
function setupKeyboardListeners() {
  document.addEventListener('keydown', (e) => {
    let key = e.key;
    let buttonId = null;
    let numVal = null;
    let opVal = null;

    // Mapeo de teclas físicas a botones correspondientes
    if (/[0-9]/.test(key)) {
      numVal = key;
    } else if (key === '.' || key === ',') {
      buttonId = 'btn-decimal';
    } else if (key === '+') {
      opVal = '+';
    } else if (key === '-') {
      opVal = '-';
    } else if (key === '*') {
      opVal = '*';
    } else if (key === '/') {
      e.preventDefault(); // Evitar comportamiento por defecto del navegador para '/'
      opVal = '/';
    } else if (key === 'Enter' || key === '=') {
      e.preventDefault();
      buttonId = 'btn-equals';
    } else if (key === 'Backspace') {
      buttonId = 'btn-backspace';
    } else if (key === 'Escape' || key.toLowerCase() === 'c') {
      buttonId = 'btn-clear';
    } else if (key === '%') {
      buttonId = 'btn-percent';
    }

    // Activar animación y ejecutar acción
    if (numVal !== null) {
      const btn = document.querySelector(`.btn-number[data-num="${numVal}"]`);
      if (btn) {
        animateButton(btn);
        handleNumber(numVal);
      }
    } else if (opVal !== null) {
      const btn = document.querySelector(`.btn-operator[data-op="${opVal}"]`);
      if (btn) {
        animateButton(btn);
        handleOperator(opVal);
      }
    } else if (buttonId) {
      const btn = document.getElementById(buttonId);
      if (btn) {
        animateButton(btn);
        
        // Ejecutar la acción asociada al botón especial
        if (buttonId === 'btn-decimal') handleDecimal();
        else if (buttonId === 'btn-equals') handleEvaluate();
        else if (buttonId === 'btn-backspace') handleBackspace();
        else if (buttonId === 'btn-clear') handleClear();
        else if (buttonId === 'btn-percent') handlePercent();
      }
    }
  });
}

// Configurar los clics del teclado en pantalla
function setupKeypadListeners() {
  keypad.addEventListener('click', (e) => {
    const target = e.target.closest('.btn');
    if (!target) return;

    animateButton(target);

    if (target.classList.contains('btn-number')) {
      if (target.dataset.num !== undefined) {
        handleNumber(target.dataset.num);
      } else if (target.id === 'btn-toggle-sign') {
        handleToggleSign();
      } else if (target.id === 'btn-decimal') {
        handleDecimal();
      }
    } else if (target.classList.contains('btn-operator')) {
      handleOperator(target.dataset.op);
    } else if (target.classList.contains('btn-function')) {
      if (target.id === 'btn-clear') {
        handleClear();
      } else if (target.id === 'btn-backspace') {
        handleBackspace();
      } else if (target.id === 'btn-percent') {
        handlePercent();
      }
    } else if (target.classList.contains('btn-equals')) {
      handleEvaluate();
    }
  });
}

// Configurar el panel de historial y su toggle móvil
function setupHistoryListeners() {
  // Toggle para móvil
  btnToggleHistoryMobile.addEventListener('click', () => {
    historyPanel.classList.toggle('active');
    
    // Cambiar el icono del botón para cerrar si está activo
    if (historyPanel.classList.contains('active')) {
      btnToggleHistoryMobile.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      `;
    } else {
      btnToggleHistoryMobile.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
      `;
    }
  });

  // Borrar historial
  btnClearHistory.addEventListener('click', () => {
    history = [];
    saveHistoryToStorage();
    renderHistory();
  });

  // Delegar clics en elementos del historial para recuperarlos
  historyList.addEventListener('click', (e) => {
    const item = e.target.closest('.history-item');
    if (!item) return;

    const result = item.dataset.result;
    if (result) {
      currentValue = result;
      shouldResetScreen = true;
      updateDisplay();
      
      // Cerrar panel de historial en móvil tras hacer clic
      if (window.innerWidth <= 768) {
        historyPanel.classList.remove('active');
        btnToggleHistoryMobile.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
        `;
      }
    }
  });
}

// Agregar clase de animación temporal al pulsar un botón
function animateButton(btn) {
  btn.classList.add('key-press-animation');
  btn.addEventListener('animationend', () => {
    btn.classList.remove('key-press-animation');
  }, { once: true });
}

// FORMATEAR NÚMEROS DE FORMA PREMIUM
function formatNumber(num) {
  if (num === 'Error' || num === Infinity || num === -Infinity) return 'Error';
  
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n)) return '0';
  
  // Manejo de notación científica para números extremadamente grandes/pequeños
  if (Math.abs(n) > 1e12 || (Math.abs(n) < 1e-6 && n !== 0)) {
    return n.toExponential(6);
  }
  
  // Limitar a un máximo de 10 decimales para evitar problemas de precisión flotante JS
  const rounded = parseFloat(n.toFixed(10));
  return rounded.toString();
}

function formatDisplay(numStr) {
  if (numStr === 'Error') return 'Error';
  if (numStr === '-') return '-';
  if (numStr.includes('e')) return numStr;
  
  const parts = numStr.split('.');
  const integerPart = parts[0];
  const decimalPart = parts.length > 1 ? '.' + parts[1] : '';
  
  const parsedInt = parseFloat(integerPart);
  if (isNaN(parsedInt)) return numStr;
  
  // Formatear la parte entera con separadores de miles de forma local
  const formatter = new Intl.NumberFormat('es-MX', { useGrouping: true });
  let formattedInt = formatter.format(parsedInt);
  
  // Conservar el signo negativo si se tiene un cero negativo
  if (parsedInt === 0 && integerPart.startsWith('-')) {
    formattedInt = '-' + formattedInt;
  }
  
  return formattedInt + decimalPart;
}

// Actualizar la pantalla de la calculadora
function updateDisplay() {
  inputDisplay.textContent = formatDisplay(currentValue);
  
  if (activeOperation && previousValue !== null) {
    const opSym = opSymbols[activeOperation] || activeOperation;
    expressionDisplay.textContent = `${formatDisplay(previousValue)} ${opSym}`;
  } else {
    expressionDisplay.textContent = '';
  }
}

// Lógica de Entrada de Números
function handleNumber(num) {
  if (shouldResetScreen || currentValue === '0') {
    currentValue = num;
    shouldResetScreen = false;
  } else {
    // Limitar la longitud máxima de dígitos para evitar que se desborde la pantalla
    if (currentValue.replace('.', '').replace('-', '').length < 15) {
      currentValue += num;
    }
  }
  updateDisplay();
}

// Lógica de Punto Decimal
function handleDecimal() {
  if (shouldResetScreen) {
    currentValue = '0.';
    shouldResetScreen = false;
    updateDisplay();
    return;
  }

  if (!currentValue.includes('.')) {
    currentValue += '.';
  }
  updateDisplay();
}

// Lógica del Botón Limpiar (AC)
function handleClear() {
  currentValue = '0';
  previousValue = null;
  activeOperation = null;
  shouldResetScreen = false;
  updateDisplay();
}

// Lógica del Botón Backspace
function handleBackspace() {
  if (shouldResetScreen) return;
  
  if (currentValue.length > 1) {
    currentValue = currentValue.slice(0, -1);
    if (currentValue === '-' || currentValue === '') {
      currentValue = '0';
    }
  } else {
    currentValue = '0';
  }
  updateDisplay();
}

// Lógica de Porcentaje
function handlePercent() {
  const val = parseFloat(currentValue);
  if (!isNaN(val)) {
    currentValue = formatNumber(val / 100);
    updateDisplay();
  }
}

// Cambiar signo (+/-)
function handleToggleSign() {
  if (currentValue === '0' || currentValue === 'Error') return;
  
  if (currentValue.startsWith('-')) {
    currentValue = currentValue.slice(1);
  } else {
    currentValue = '-' + currentValue;
  }
  updateDisplay();
}

// Lógica de Operadores (+, -, *, /)
function handleOperator(op) {
  if (activeOperation !== null && !shouldResetScreen) {
    // Si ya hay una operación pendiente y el usuario presiona otro operador
    // después de ingresar un número, ejecutamos el cálculo anterior primero.
    const result = calculate(previousValue, currentValue, activeOperation);
    if (result === 'Error') {
      currentValue = 'Error';
      previousValue = null;
      activeOperation = null;
      shouldResetScreen = true;
      updateDisplay();
      return;
    }
    previousValue = formatNumber(result);
    currentValue = previousValue;
  } else {
    previousValue = currentValue;
  }
  
  activeOperation = op;
  shouldResetScreen = true;
  updateDisplay();
}

// Lógica del botón de Igual (=)
function handleEvaluate() {
  if (activeOperation === null || previousValue === null || shouldResetScreen) return;

  const firstVal = previousValue;
  const secondVal = currentValue;
  const result = calculate(firstVal, secondVal, activeOperation);
  
  const formattedResult = formatNumber(result);
  
  // Guardar en el historial
  const opSym = opSymbols[activeOperation] || activeOperation;
  const expr = `${formatDisplay(firstVal)} ${opSym} ${formatDisplay(secondVal)} =`;
  
  addHistoryItem(expr, formattedResult);
  
  // Actualizar estados
  currentValue = formattedResult;
  previousValue = null;
  activeOperation = null;
  shouldResetScreen = true;
  
  updateDisplay();
}

// Función auxiliar para cálculo matemático
function calculate(a, b, op) {
  const numA = parseFloat(a);
  const numB = parseFloat(b);
  
  if (isNaN(numA) || isNaN(numB)) return 'Error';
  
  switch (op) {
    case '+':
      return numA + numB;
    case '-':
      return numA - numB;
    case '*':
      return numA * numB;
    case '/':
      return numB === 0 ? 'Error' : numA / numB;
    default:
      return numB;
  }
}

// --- GESTIÓN DEL HISTORIAL ---

function addHistoryItem(expression, result) {
  // Evitar agregar errores al historial si se prefiere
  if (result === 'Error') return;

  // Agregar al inicio del arreglo
  history.unshift({ expression, result });
  
  // Limitar el historial a las últimas 30 operaciones
  if (history.length > 30) {
    history.pop();
  }
  
  saveHistoryToStorage();
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';
  
  if (history.length === 0) {
    historyList.innerHTML = `
      <li class="history-empty" id="history-empty">No hay operaciones recientes</li>
    `;
    return;
  }
  
  history.forEach(item => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.dataset.result = item.result;
    
    li.innerHTML = `
      <span class="history-expr">${item.expression}</span>
      <span class="history-result">${formatDisplay(item.result)}</span>
    `;
    
    historyList.appendChild(li);
  });
}

function saveHistoryToStorage() {
  localStorage.setItem('calc_history', JSON.stringify(history));
}

function loadHistoryFromStorage() {
  const stored = localStorage.getItem('calc_history');
  if (stored) {
    try {
      history = JSON.parse(stored);
    } catch (e) {
      history = [];
    }
  }
  renderHistory();
}
