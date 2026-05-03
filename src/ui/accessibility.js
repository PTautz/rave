function setPressedState(elements, selectedPredicate) {
  elements.forEach((element) => {
    element.setAttribute('aria-pressed', selectedPredicate(element) ? 'true' : 'false');
  });
}

function setRadioState(elements, selectedPredicate) {
  elements.forEach((element) => {
    const isSelected = selectedPredicate(element);
    element.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    element.setAttribute('tabindex', isSelected ? '0' : '-1');
  });
}

function wireSeverityKeyboard(root) {
  const cards = Array.from(root.querySelectorAll('.sev-card'));
  const getIndex = (element) => cards.indexOf(element);

  cards.forEach((card) => {
    card.addEventListener('keydown', (event) => {
      const currentIndex = getIndex(card);
      if (currentIndex === -1) {
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        card.click();
        return;
      }

      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
        return;
      }

      event.preventDefault();
      const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = (currentIndex + step + cards.length) % cards.length;
      cards[nextIndex]?.focus();
      cards[nextIndex]?.click();
    });
  });
}

export function refreshAccessibilityState(root, state) {
  setPressedState(Array.from(root.querySelectorAll('.mode-btn')), (element) => {
    return element.dataset.mode === state.mode;
  });

  setPressedState(Array.from(root.querySelectorAll('.worker-btn')), (element) => {
    return element.classList.contains(state.workerType);
  });

  setRadioState(Array.from(root.querySelectorAll('.sev-card')), (element) => {
    return element.classList.contains(state.severity.toLowerCase());
  });
}

export function initializeAccessibility(root, state) {
  const modeButtons = Array.from(root.querySelectorAll('.mode-btn'));
  modeButtons.forEach((button) => {
    button.setAttribute('type', 'button');
  });

  const workerButtons = Array.from(root.querySelectorAll('.worker-btn'));
  workerButtons.forEach((button) => {
    button.setAttribute('type', 'button');
  });

  const severityGrid = root.querySelector('.severity-grid');
  if (severityGrid) {
    severityGrid.setAttribute('role', 'radiogroup');
    severityGrid.setAttribute('aria-label', 'Nivel de severidade');
  }

  root.querySelectorAll('.sev-card').forEach((card) => {
    card.setAttribute('role', 'radio');
  });

  root.querySelectorAll('.field').forEach((field, index) => {
    const input = field.querySelector('input, select');
    const label = field.querySelector('label');
    const hint = field.querySelector('.hint');

    if (!input) {
      return;
    }

    if (label && !label.id) {
      label.id = `field-label-${index + 1}`;
    }

    if (hint && !hint.id) {
      hint.id = `field-hint-${index + 1}`;
    }

    if (label?.id) {
      input.setAttribute('aria-labelledby', label.id);
    }

    if (hint?.id) {
      input.setAttribute('aria-describedby', hint.id);
    }
  });

  root.getElementById('severity-feedback')?.setAttribute('aria-live', 'polite');
  root.getElementById('mode-feedback-card')?.setAttribute('aria-live', 'polite');
  root.getElementById('worker-note')?.setAttribute('aria-live', 'polite');
  root.getElementById('iar-display')?.setAttribute('aria-live', 'polite');
  root.getElementById('iar-sub')?.setAttribute('aria-live', 'polite');
  root.getElementById('decision-badge')?.setAttribute('aria-live', 'polite');

  wireSeverityKeyboard(root);
  refreshAccessibilityState(root, state);
}
