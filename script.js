/**
 * Gold FX Trade Calculator — script.js
 *
 * Calculation formulas:
 *   BUY:  SL = Entry - 2.65 | TP = Entry + 3.00 | BE = Entry + 2.00
 *   SELL: SL = Entry + 2.65 | TP = Entry - 3.00 | BE = Entry - 2.00
 */

'use strict';

/* -------------------------------------------------------
   Constants — trade offsets
------------------------------------------------------- */
const TRADE_CONFIG = {
  buy: {
    slOffset: -2.65,
    tpOffset: +3.00,
    beOffset: +2.00,
  },
  sell: {
    slOffset: +2.65,
    tpOffset: -3.00,
    beOffset: -2.00,
  },
};

/* -------------------------------------------------------
   State
------------------------------------------------------- */
let lastDirection = null; // tracks the most recently used trade direction

/* -------------------------------------------------------
   DOM References
------------------------------------------------------- */
const entryPriceInput   = document.getElementById('entryPrice');
const buyBtn            = document.getElementById('buyBtn');
const sellBtn           = document.getElementById('sellBtn');
const resetBtn          = document.getElementById('resetBtn');
const entryPriceError   = document.getElementById('entryPriceError');
const resultsSection    = document.getElementById('resultsSection');
const resultsDirectionBadge = document.getElementById('resultsDirectionBadge');

const resEntryPrice     = document.getElementById('resEntryPrice');
const resStopLoss       = document.getElementById('resStopLoss');
const resTakeProfit     = document.getElementById('resTakeProfit');
const resBreakEven      = document.getElementById('resBreakEven');
const resSLDelta        = document.getElementById('resSLDelta');
const resTPDelta        = document.getElementById('resTPDelta');
const resBEDelta        = document.getElementById('resBEDelta');

/* -------------------------------------------------------
   Utility — round and format to exactly 2 decimal places
   Uses toFixed(2) directly; parseFloat first ensures clean
   arithmetic is done before display conversion.
------------------------------------------------------- */
function formatPrice(value) {
  return parseFloat(value).toFixed(2);
}

/**
 * Returns a signed delta string, e.g. "−2.65" or "+3.00"
 */
function formatDelta(offset) {
  const abs = Math.abs(offset).toFixed(2);
  return offset < 0 ? `−${abs}` : `+${abs}`;
}

/* -------------------------------------------------------
   getEntryPrice — reads and parses the input value
------------------------------------------------------- */
function getEntryPrice() {
  return parseFloat(entryPriceInput.value.trim());
}

/* -------------------------------------------------------
   validateEntryPrice — returns true if valid, shows error if not
------------------------------------------------------- */
function validateEntryPrice() {
  const price = getEntryPrice();
  const isValid = !isNaN(price) && price > 0 && entryPriceInput.value.trim() !== '';

  if (!isValid) {
    showError();
  } else {
    clearError();
  }

  return isValid;
}

/* -------------------------------------------------------
   showError / clearError — validation feedback helpers
------------------------------------------------------- */
function showError() {
  entryPriceInput.classList.add('is-invalid');
  entryPriceError.hidden = false;
}

function clearError() {
  entryPriceInput.classList.remove('is-invalid');
  entryPriceError.hidden = true;
}

/* -------------------------------------------------------
   setActiveButton — highlights the selected trade direction
------------------------------------------------------- */
function setActiveButton(direction) {
  buyBtn.classList.toggle('active', direction === 'buy');
  sellBtn.classList.toggle('active', direction === 'sell');

  buyBtn.setAttribute('aria-pressed', direction === 'buy' ? 'true' : 'false');
  sellBtn.setAttribute('aria-pressed', direction === 'sell' ? 'true' : 'false');
}

/* -------------------------------------------------------
   calculateTrade — core logic, called with 'buy' or 'sell'
------------------------------------------------------- */
function calculateTrade(direction) {
  // Clear any previous error before validating fresh
  clearError();

  if (!validateEntryPrice()) {
    return; // abort — show error, don't calculate
  }

  const entryPrice = getEntryPrice();
  const config     = TRADE_CONFIG[direction];

  // Arithmetic is performed on raw floats; toFixed(2) applied at display
  const stopLoss   = entryPrice + config.slOffset;
  const takeProfit = entryPrice + config.tpOffset;
  const breakEven  = entryPrice + config.beOffset;

  // Update state
  lastDirection = direction;
  setActiveButton(direction);

  // Display results
  displayResults(direction, entryPrice, stopLoss, takeProfit, breakEven, config);
}

/* -------------------------------------------------------
   displayResults — renders the results panel
------------------------------------------------------- */
function displayResults(direction, entryPrice, stopLoss, takeProfit, breakEven, config) {
  // Badge
  resultsDirectionBadge.textContent = direction.toUpperCase();
  resultsDirectionBadge.className   = 'direction-badge';
  resultsDirectionBadge.classList.add(direction === 'buy' ? 'badge--buy' : 'badge--sell');

  // Values
  resEntryPrice.textContent = formatPrice(entryPrice);
  resStopLoss.textContent   = formatPrice(stopLoss);
  resTakeProfit.textContent = formatPrice(takeProfit);
  resBreakEven.textContent  = formatPrice(breakEven);

  // Deltas (distance labels)
  resSLDelta.textContent = formatDelta(config.slOffset);
  resTPDelta.textContent = formatDelta(config.tpOffset);
  resBEDelta.textContent = formatDelta(config.beOffset);

  // Reveal results section (re-trigger animation each time)
  resultsSection.hidden = false;
  resultsSection.style.animation = 'none';
  // Force reflow to restart animation
  void resultsSection.offsetWidth;
  resultsSection.style.animation = '';
}

/* -------------------------------------------------------
   resetCalculator — clears everything and returns to initial state
------------------------------------------------------- */
function resetCalculator() {
  // Clear input
  entryPriceInput.value = '';
  clearError();

  // Reset buttons
  lastDirection = null;
  buyBtn.classList.remove('active');
  sellBtn.classList.remove('active');
  buyBtn.setAttribute('aria-pressed', 'false');
  sellBtn.setAttribute('aria-pressed', 'false');

  // Hide results
  resultsSection.hidden = true;

  // Return focus to input for immediate re-use
  entryPriceInput.focus();
}

/* -------------------------------------------------------
   Event Listeners
------------------------------------------------------- */

// BUY button
buyBtn.addEventListener('click', () => {
  calculateTrade('buy');
});

// SELL button
sellBtn.addEventListener('click', () => {
  calculateTrade('sell');
});

// RESET button
resetBtn.addEventListener('click', () => {
  resetCalculator();
});

// ENTER key on the entry price input
entryPriceInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;

  if (lastDirection) {
    // Repeat calculation with last used direction
    calculateTrade(lastDirection);
  } else {
    // No direction selected yet — default to BUY and highlight it
    calculateTrade('buy');
  }
});

// Clear error and stale results when the user starts editing the price
entryPriceInput.addEventListener('input', () => {
  // Clear error state as user types
  clearError();

  // Hide outdated results when entry price changes meaningfully
  if (!resultsSection.hidden) {
    resultsSection.hidden = true;
    // Reset button active states to signal recalculation is needed
    buyBtn.classList.remove('active');
    sellBtn.classList.remove('active');
    buyBtn.setAttribute('aria-pressed', 'false');
    sellBtn.setAttribute('aria-pressed', 'false');
    lastDirection = null;
  }
});

/* -------------------------------------------------------
   Init — auto-focus the entry price field on load
------------------------------------------------------- */
window.addEventListener('DOMContentLoaded', () => {
  entryPriceInput.focus();
});

/* -------------------------------------------------------
   PWA — Service Worker Registration
   Registration errors are caught and logged so they never
   impact the calculator's core functionality.
------------------------------------------------------- */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./service-worker.js', { scope: './' })
      .then((registration) => {
        console.log('[App] Service Worker registered. Scope:', registration.scope);

        // Listen for a new SW waiting to take over (update available).
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // A new SW is installed and waiting. The page will use it on next load.
              console.log('[App] New Service Worker installed. Reload to apply update.');
            }
          });
        });
      })
      .catch((error) => {
        // Log the error — do NOT disrupt the calculator.
        console.warn('[App] Service Worker registration failed:', error);
      });
  });
}
