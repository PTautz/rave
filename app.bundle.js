(() => {
  // src/core/bayesian.js
  function assertFiniteNumber(value, name) {
    if (typeof value !== "number" || Number.isNaN(value) || !Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number.`);
    }
  }
  function getErrorPosterior(input) {
    const { errorsObserved, sampleSize } = input;
    assertFiniteNumber(errorsObserved, "errorsObserved");
    assertFiniteNumber(sampleSize, "sampleSize");
    if (!Number.isInteger(errorsObserved) || errorsObserved < 0) {
      throw new RangeError("errorsObserved must be an integer greater than or equal to 0.");
    }
    if (!Number.isInteger(sampleSize) || sampleSize <= 0) {
      throw new RangeError("sampleSize must be an integer greater than 0.");
    }
    if (errorsObserved > sampleSize) {
      throw new RangeError("errorsObserved cannot exceed sampleSize.");
    }
    const alpha = 1 + errorsObserved;
    const beta = 1 + (sampleSize - errorsObserved);
    const total = alpha + beta;
    const variance = alpha * beta / total ** 2 / (total + 1);
    return {
      alpha,
      beta,
      mean: alpha / total,
      variance,
      std: Math.sqrt(variance)
    };
  }

  // src/core/constants.js
  var LABOR_MULTIPLIERS = Object.freeze({
    BR: 2,
    US: 1.15,
    EU: 1.4
  });
  var PRODUCTIVE_HOURS = 1700;
  var CURRENCY_SYMBOLS = Object.freeze({
    BR: "R$",
    US: "USD ",
    EU: "EUR "
  });
  var WORKER_TYPE_MULT = Object.freeze({
    employee: null,
    contractor: 1,
    freelancer: 1,
    pj: 1
  });
  var SEVERITY_LEVELS = Object.freeze(["S1", "S2", "S3", "S4"]);
  var DECISION_THRESHOLDS = Object.freeze({
    GO: 2,
    GO_MONITOR: 1,
    PILOT: 0.7
  });

  // src/core/decision.js
  function classifyDecision(input) {
    const { severity, iar } = input;
    if (!SEVERITY_LEVELS.includes(severity)) {
      throw new RangeError(`severity must be one of ${SEVERITY_LEVELS.join(", ")}.`);
    }
    if (severity === "S4") {
      return {
        code: "VETO",
        badgeRequired: true,
        humanReviewRequired: true
      };
    }
    if (typeof iar !== "number" || Number.isNaN(iar)) {
      throw new TypeError("iar must be a number.");
    }
    let code = "WAIT";
    if (iar > DECISION_THRESHOLDS.GO) {
      code = "GO";
    } else if (iar > DECISION_THRESHOLDS.GO_MONITOR) {
      code = "GO_MONITOR";
    } else if (iar > DECISION_THRESHOLDS.PILOT) {
      code = "PILOT";
    }
    return {
      code,
      badgeRequired: severity === "S3",
      humanReviewRequired: severity === "S3"
    };
  }

  // src/core/formulas.js
  function assertFiniteNumber2(value, name, options = {}) {
    const { min, allowZero = true } = options;
    if (typeof value !== "number" || Number.isNaN(value) || !Number.isFinite(value)) {
      throw new TypeError(`${name} must be a finite number.`);
    }
    if (min !== void 0 && value < min) {
      throw new RangeError(`${name} must be greater than or equal to ${min}.`);
    }
    if (!allowZero && value === 0) {
      throw new RangeError(`${name} must be greater than 0.`);
    }
  }
  function getLaborMultiplier(input = {}) {
    const workerType = input.workerType ?? "employee";
    const country = input.country ?? "BR";
    if (Object.prototype.hasOwnProperty.call(WORKER_TYPE_MULT, workerType)) {
      const override = WORKER_TYPE_MULT[workerType];
      if (override !== null) {
        return override;
      }
    }
    return LABOR_MULTIPLIERS[country] ?? LABOR_MULTIPLIERS.BR;
  }
  function calcCHE_t(input) {
    const {
      salary,
      workerType = "employee",
      country = "BR",
      minutesPerTask,
      productiveHours = PRODUCTIVE_HOURS
    } = input;
    assertFiniteNumber2(salary, "salary", { min: 0 });
    assertFiniteNumber2(minutesPerTask, "minutesPerTask", { min: 0, allowZero: false });
    assertFiniteNumber2(productiveHours, "productiveHours", { min: 0, allowZero: false });
    const multiplier = getLaborMultiplier({ workerType, country });
    const tasksPerHour = 60 / minutesPerTask;
    return salary * multiplier / (productiveHours * tasksPerHour);
  }
  function calcCA_t(input) {
    const { agentCostDirect } = input;
    assertFiniteNumber2(agentCostDirect, "agentCostDirect", { min: 0 });
    return agentCostDirect;
  }
  function calcCV_t(input) {
    const {
      pctReview,
      reviewMinutesPerTask,
      salary,
      workerType = "employee",
      country = "BR",
      productiveHours = PRODUCTIVE_HOURS
    } = input;
    assertFiniteNumber2(pctReview, "pctReview", { min: 0 });
    assertFiniteNumber2(reviewMinutesPerTask, "reviewMinutesPerTask", { min: 0 });
    assertFiniteNumber2(salary, "salary", { min: 0 });
    assertFiniteNumber2(productiveHours, "productiveHours", { min: 0, allowZero: false });
    const chePerHour = salary * getLaborMultiplier({ workerType, country }) / productiveHours;
    return pctReview * (reviewMinutesPerTask / 60) * chePerHour;
  }
  function calcCFE_t(input) {
    const { errorsObserved, sampleSize, failureLoss, reversibility } = input;
    const posterior = getErrorPosterior({ errorsObserved, sampleSize });
    assertFiniteNumber2(failureLoss, "failureLoss", { min: 0 });
    assertFiniteNumber2(reversibility, "reversibility", { min: 0 });
    if (reversibility > 1) {
      throw new RangeError("reversibility must be less than or equal to 1.");
    }
    return posterior.mean * failureLoss * (1 - reversibility);
  }
  function calcCG_t(input) {
    const {
      monthlyVolume,
      pctReview,
      reviewCapacityMonthly = null,
      waitingCostPerTask = 0
    } = input;
    assertFiniteNumber2(monthlyVolume, "monthlyVolume", { min: 0, allowZero: false });
    assertFiniteNumber2(pctReview, "pctReview", { min: 0 });
    assertFiniteNumber2(waitingCostPerTask, "waitingCostPerTask", { min: 0 });
    if (reviewCapacityMonthly === null || reviewCapacityMonthly === void 0) {
      return 0;
    }
    assertFiniteNumber2(reviewCapacityMonthly, "reviewCapacityMonthly", {
      min: 0
    });
    const reviewVolume = monthlyVolume * pctReview;
    const excess = Math.max(0, reviewVolume - reviewCapacityMonthly);
    return excess * waitingCostPerTask / monthlyVolume;
  }
  function calcIAR(input) {
    const { che_t, ca_t, cv_t, cfe_t, cg_t } = input;
    assertFiniteNumber2(che_t, "che_t", { min: 0 });
    assertFiniteNumber2(ca_t, "ca_t", { min: 0 });
    assertFiniteNumber2(cv_t, "cv_t", { min: 0 });
    assertFiniteNumber2(cfe_t, "cfe_t", { min: 0 });
    assertFiniteNumber2(cg_t, "cg_t", { min: 0 });
    const denominator = ca_t + cv_t + cfe_t + cg_t;
    return denominator > 0 ? che_t / denominator : Number.POSITIVE_INFINITY;
  }

  // src/ui/accessibility.js
  function setPressedState(elements, selectedPredicate) {
    elements.forEach((element) => {
      element.setAttribute("aria-pressed", selectedPredicate(element) ? "true" : "false");
    });
  }
  function setRadioState(elements, selectedPredicate) {
    elements.forEach((element) => {
      const isSelected = selectedPredicate(element);
      element.setAttribute("aria-checked", isSelected ? "true" : "false");
      element.setAttribute("tabindex", isSelected ? "0" : "-1");
    });
  }
  function wireSeverityKeyboard(root) {
    const cards = Array.from(root.querySelectorAll(".sev-card"));
    const getIndex = (element) => cards.indexOf(element);
    cards.forEach((card) => {
      card.addEventListener("keydown", (event) => {
        const currentIndex = getIndex(card);
        if (currentIndex === -1) {
          return;
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          card.click();
          return;
        }
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft" && event.key !== "ArrowDown" && event.key !== "ArrowUp") {
          return;
        }
        event.preventDefault();
        const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : -1;
        const nextIndex = (currentIndex + step + cards.length) % cards.length;
        cards[nextIndex]?.focus();
        cards[nextIndex]?.click();
      });
    });
  }
  function refreshAccessibilityState(root, state2) {
    setPressedState(Array.from(root.querySelectorAll(".mode-btn")), (element) => {
      return element.dataset.mode === state2.mode;
    });
    setPressedState(Array.from(root.querySelectorAll(".worker-btn")), (element) => {
      return element.classList.contains(state2.workerType);
    });
    setRadioState(Array.from(root.querySelectorAll(".sev-card")), (element) => {
      return element.classList.contains(state2.severity.toLowerCase());
    });
  }
  function initializeAccessibility(root, state2) {
    const modeButtons = Array.from(root.querySelectorAll(".mode-btn"));
    modeButtons.forEach((button) => {
      button.setAttribute("type", "button");
    });
    const workerButtons = Array.from(root.querySelectorAll(".worker-btn"));
    workerButtons.forEach((button) => {
      button.setAttribute("type", "button");
    });
    const severityGrid = root.querySelector(".severity-grid");
    if (severityGrid) {
      severityGrid.setAttribute("role", "radiogroup");
      severityGrid.setAttribute("aria-label", "Nivel de severidade");
    }
    root.querySelectorAll(".sev-card").forEach((card) => {
      card.setAttribute("role", "radio");
    });
    root.querySelectorAll(".field").forEach((field, index) => {
      const input = field.querySelector("input, select");
      const label = field.querySelector("label");
      const hint = field.querySelector(".hint");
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
        input.setAttribute("aria-labelledby", label.id);
      }
      if (hint?.id) {
        input.setAttribute("aria-describedby", hint.id);
      }
    });
    root.getElementById("severity-feedback")?.setAttribute("aria-live", "polite");
    root.getElementById("mode-feedback-card")?.setAttribute("aria-live", "polite");
    root.getElementById("worker-note")?.setAttribute("aria-live", "polite");
    root.getElementById("iar-display")?.setAttribute("aria-live", "polite");
    root.getElementById("iar-sub")?.setAttribute("aria-live", "polite");
    root.getElementById("decision-badge")?.setAttribute("aria-live", "polite");
    wireSeverityKeyboard(root);
    refreshAccessibilityState(root, state2);
  }

  // src/ui/form-binding.js
  var DEFAULT_FORM_VALUES = Object.freeze({
    scenario_name: "Triagem de chamados de suporte",
    country: "BR",
    salary_annual_p50: 6e4,
    salary_annual_p10: 54e3,
    salary_annual_p90: 72e3,
    minutes_per_task: 10,
    agent_cost_p50: 1.5,
    agent_cost_p10: 0.8,
    agent_cost_p90: 3,
    agent_source: "estimated",
    errors_observed: 4,
    sample_size: 40,
    failure_loss_p10: 50,
    failure_loss_p50: 200,
    failure_loss_p90: 800,
    reversibility_p50: 0.7,
    monthly_volume: 5e3,
    pct_requiring_review_p50: 0.2,
    review_minutes_per_task: 5,
    review_capacity_monthly: 1500,
    waiting_cost_per_task: 8,
    erlang_arrival_rate: 25,
    erlang_service_rate: 4,
    erlang_n_servers: 8
  });
  function clampNumber(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }
  function clampMin(value, min) {
    return Math.max(value, min);
  }
  function clampIntegerMin(value, min) {
    return Math.max(min, Math.floor(value));
  }
  function setElementValue(element, value) {
    if (!element) {
      return;
    }
    element.value = String(value);
  }
  function applyFilledState(root) {
    root.querySelectorAll("input, select").forEach((element) => {
      const hasValue = element.value.trim() !== "";
      element.classList.toggle("has-value", hasValue);
    });
  }
  function readFormValues(root, state2) {
    const readText = (id, fallback = "") => root.getElementById(id)?.value?.trim() || fallback;
    const readNumber = (id, fallback) => {
      const rawValue = root.getElementById(id)?.value;
      if (rawValue === void 0 || rawValue === null || rawValue === "") {
        return fallback;
      }
      const parsed = Number.parseFloat(rawValue);
      return Number.isFinite(parsed) ? parsed : fallback;
    };
    const reviewCapacity = readNumber(
      "review_capacity_monthly",
      DEFAULT_FORM_VALUES.review_capacity_monthly
    );
    const salary = clampMin(
      readNumber("salary_annual_p50", DEFAULT_FORM_VALUES.salary_annual_p50),
      0
    );
    const salaryP10 = clampMin(
      readNumber("salary_annual_p10", DEFAULT_FORM_VALUES.salary_annual_p10),
      0
    );
    const salaryP90 = clampMin(
      readNumber("salary_annual_p90", DEFAULT_FORM_VALUES.salary_annual_p90),
      0
    );
    const minutesPerTask = clampMin(
      readNumber("minutes_per_task", DEFAULT_FORM_VALUES.minutes_per_task),
      0.5
    );
    const agentCostDirect = clampMin(
      readNumber("agent_cost_p50", DEFAULT_FORM_VALUES.agent_cost_p50),
      0
    );
    const agentCostP10 = clampMin(
      readNumber("agent_cost_p10", DEFAULT_FORM_VALUES.agent_cost_p10),
      0
    );
    const agentCostP90 = clampMin(
      readNumber("agent_cost_p90", DEFAULT_FORM_VALUES.agent_cost_p90),
      0
    );
    const errorsObserved = clampIntegerMin(
      readNumber("errors_observed", DEFAULT_FORM_VALUES.errors_observed),
      0
    );
    const sampleSize = clampIntegerMin(
      readNumber("sample_size", DEFAULT_FORM_VALUES.sample_size),
      1
    );
    const failureLossP10 = clampMin(
      readNumber("failure_loss_p10", DEFAULT_FORM_VALUES.failure_loss_p10),
      0
    );
    const failureLoss = clampMin(
      readNumber("failure_loss_p50", DEFAULT_FORM_VALUES.failure_loss_p50),
      0
    );
    const failureLossP90 = clampMin(
      readNumber("failure_loss_p90", DEFAULT_FORM_VALUES.failure_loss_p90),
      0
    );
    const reversibility = clampNumber(
      readNumber("reversibility_p50", DEFAULT_FORM_VALUES.reversibility_p50),
      0,
      1
    );
    const monthlyVolume = clampIntegerMin(
      readNumber("monthly_volume", DEFAULT_FORM_VALUES.monthly_volume),
      1
    );
    const pctReview = clampNumber(
      readNumber("pct_requiring_review_p50", DEFAULT_FORM_VALUES.pct_requiring_review_p50),
      0,
      1
    );
    const reviewMinutesPerTask = clampMin(
      readNumber("review_minutes_per_task", DEFAULT_FORM_VALUES.review_minutes_per_task),
      0
    );
    const waitingCostPerTask = clampMin(
      readNumber("waiting_cost_per_task", DEFAULT_FORM_VALUES.waiting_cost_per_task),
      0
    );
    const erlangArrivalRate = clampMin(
      readNumber("erlang_arrival_rate", DEFAULT_FORM_VALUES.erlang_arrival_rate),
      0.1
    );
    const erlangServiceRate = clampMin(
      readNumber("erlang_service_rate", DEFAULT_FORM_VALUES.erlang_service_rate),
      0.1
    );
    return {
      scenarioName: readText("scenario_name", DEFAULT_FORM_VALUES.scenario_name),
      country: readText("country", state2.country || DEFAULT_FORM_VALUES.country),
      salary,
      salaryP10,
      salaryP90,
      minutesPerTask,
      agentCostDirect,
      agentCostP10,
      agentCostP90,
      agentSource: readText("agent_source", DEFAULT_FORM_VALUES.agent_source),
      errorsObserved,
      sampleSize,
      failureLossP10,
      failureLoss,
      failureLossP90,
      reversibility,
      monthlyVolume,
      pctReview,
      reviewMinutesPerTask,
      reviewCapacityMonthly: state2.mode === "rapido" || reviewCapacity <= 0 ? null : clampMin(reviewCapacity, 0),
      waitingCostPerTask,
      erlangArrivalRate,
      erlangServiceRate,
      erlangServers: clampIntegerMin(
        readNumber("erlang_n_servers", DEFAULT_FORM_VALUES.erlang_n_servers),
        1
      ),
      workerType: state2.workerType,
      severity: state2.severity,
      mode: state2.mode
    };
  }
  function bindForm(root, state2, actions) {
    root.querySelectorAll(".mode-btn").forEach((button) => {
      button.addEventListener("click", () => {
        actions.applyMode(root, state2, button.dataset.mode);
        actions.recalculate();
      });
    });
    root.querySelectorAll(".sev-card").forEach((card) => {
      const severity = Array.from(card.classList).find((value) => /^s[1-4]$/.test(value));
      if (!severity) {
        return;
      }
      card.addEventListener("click", () => {
        actions.applySeverity(root, state2, severity.toUpperCase());
        actions.recalculate();
      });
    });
    root.querySelectorAll(".worker-btn").forEach((button) => {
      const workerType = ["employee", "contractor", "pj", "freelancer"].find(
        (value) => button.classList.contains(value)
      );
      if (!workerType) {
        return;
      }
      button.addEventListener("click", () => {
        actions.applyWorkerType(root, state2, workerType);
        actions.recalculate();
      });
    });
    root.querySelectorAll("input, select").forEach((element) => {
      const eventName = element.tagName === "SELECT" ? "change" : "input";
      element.addEventListener(eventName, () => {
        applyFilledState(root);
        state2.country = root.getElementById("country")?.value || state2.country;
        actions.recalculate();
      });
    });
    root.querySelector(".yaml-copy")?.addEventListener("click", () => {
      actions.copyYaml();
    });
    root.querySelector(".cta-secondary")?.addEventListener("click", () => {
      resetForm(root, state2, actions);
    });
  }
  function resetForm(root, state2, actions) {
    for (const [id, value] of Object.entries(DEFAULT_FORM_VALUES)) {
      setElementValue(root.getElementById(id), value);
    }
    actions.applyWorkerType(root, state2, "employee");
    actions.applySeverity(root, state2, "S2");
    actions.applyMode(root, state2, "rapido");
    state2.country = DEFAULT_FORM_VALUES.country;
    applyFilledState(root);
    actions.recalculate();
  }

  // src/ui/context-help.js
  var HELP_CONTENT = {
    scenario_name: {
      title: "Nome do cen\xE1rio",
      body: "\xC9 s\xF3 o nome deste caso no relat\xF3rio. N\xE3o muda a conta, mas ajuda voc\xEA a n\xE3o confundir cen\xE1rios."
    },
    country: {
      title: "Pa\xEDs e moeda",
      body: "Define a moeda exibida e o multiplicador padr\xE3o de custo trabalhista quando o v\xEDnculo \xE9 CLT."
    },
    "mode-rapido": {
      title: "Modo r\xE1pido",
      body: "Mostra apenas o essencial para uma leitura inicial do cen\xE1rio."
    },
    "mode-padrao": {
      title: "Modo padr\xE3o",
      body: "Abre mais campos para lidar com incerteza e revis\xE3o humana de forma mais realista."
    },
    "mode-avancado": {
      title: "Modo avan\xE7ado",
      body: "Exibe par\xE2metros operacionais t\xE9cnicos, como fila de revis\xE3o e capacidade do time."
    },
    "severity-s1": {
      title: "Severidade S1",
      body: "Erro de baixo impacto e normalmente f\xE1cil de corrigir."
    },
    "severity-s2": {
      title: "Severidade S2",
      body: "Impacto moderado. Ainda pode automatizar, mas o acompanhamento fica mais importante."
    },
    "severity-s3": {
      title: "Severidade S3",
      body: "Impacto alto. O fluxo pede revis\xE3o humana obrigat\xF3ria."
    },
    "severity-s4": {
      title: "Severidade S4",
      body: "Risco irrevers\xEDvel, legal ou de vida. O sistema retorna veto para autonomia plena."
    },
    "worker-employee": {
      title: "CLT ou empregado",
      body: "O modelo aplica encargos trabalhistas sobre o sal\xE1rio bruto anual."
    },
    "worker-contractor": {
      title: "Terceiro ou contractor",
      body: "Entra como custo direto, sem os encargos de CLT no c\xE1lculo."
    },
    "worker-pj": {
      title: "PJ ou freelancer",
      body: "Tamb\xE9m entra como custo direto, sem encargos trabalhistas de CLT."
    },
    salary_annual_p50: {
      title: "Sal\xE1rio anual central",
      body: "Seu melhor palpite para o custo humano anual hoje."
    },
    minutes_per_task: {
      title: "Minutos por tarefa",
      body: "Quanto tempo uma pessoa leva, em m\xE9dia, para concluir uma tarefa inteira."
    },
    agent_cost_p50: {
      title: "Custo do agente",
      body: "Quanto custa rodar a automa\xE7\xE3o uma vez, na sua melhor estimativa."
    },
    agent_source: {
      title: "Fonte do dado",
      body: "Mostra se esse n\xFAmero veio de medi\xE7\xE3o real, estimativa ou ainda \xE9 desconhecido."
    },
    errors_observed: {
      title: "Erros observados",
      body: "Quantos erros reais voc\xEA viu no piloto ou no teste."
    },
    sample_size: {
      title: "Tamanho da amostra",
      body: "Quantos casos foram testados no total. Isso muda a confian\xE7a da taxa de erro."
    },
    failure_loss_p50: {
      title: "Custo de falha",
      body: "Quanto custa, na sua melhor estimativa, quando o agente erra."
    },
    reversibility_p50: {
      title: "Reversibilidade",
      body: "Quanto do dano de um erro pode ser corrigido depois."
    },
    monthly_volume: {
      title: "Volume mensal",
      body: "Quantas tarefas esse processo gera por m\xEAs."
    },
    pct_requiring_review_p50: {
      title: "Percentual com revis\xE3o",
      body: "Qual fatia das tarefas ainda precisa de uma pessoa revisando depois."
    },
    review_minutes_per_task: {
      title: "Minutos de revis\xE3o",
      body: "Quanto tempo a revis\xE3o humana leva quando ela acontece."
    },
    review_capacity_monthly: {
      title: "Capacidade de revis\xE3o",
      body: "Quantas tarefas o time consegue revisar sem formar fila."
    },
    waiting_cost_per_task: {
      title: "Custo de espera",
      body: "Quanto custa deixar um caso parado aguardando revis\xE3o."
    },
    erlang_arrival_rate: {
      title: "Chegadas por hora",
      body: "Quantas tarefas entram na fila de revis\xE3o a cada hora."
    },
    erlang_service_rate: {
      title: "Atendimento por hora",
      body: "Quantos casos cada revisor consegue fechar por hora."
    },
    erlang_n_servers: {
      title: "N\xFAmero de revisores",
      body: "Quantas pessoas atendem a fila ao mesmo tempo."
    }
  };
  function getTooltipElements(root) {
    return {
      tooltip: root.getElementById("context-tooltip"),
      title: root.getElementById("context-tooltip-title"),
      body: root.getElementById("context-tooltip-body")
    };
  }
  function positionTooltip(root, target) {
    const { tooltip } = getTooltipElements(root);
    if (!tooltip) {
      return;
    }
    const spacing = 12;
    const rect = target.getBoundingClientRect();
    const tooltipWidth = tooltip.offsetWidth || 260;
    const tooltipHeight = tooltip.offsetHeight || 80;
    let left = rect.left + rect.width / 2 - tooltipWidth / 2;
    let top = rect.bottom + spacing;
    if (top + tooltipHeight > window.innerHeight - 12) {
      top = rect.top - tooltipHeight - spacing;
    }
    if (top < 12) {
      top = Math.max(12, Math.min(rect.top, window.innerHeight - tooltipHeight - 12));
    }
    left = Math.max(12, Math.min(left, window.innerWidth - tooltipWidth - 12));
    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
  }
  function showTooltip(root, target, key) {
    const content = HELP_CONTENT[key];
    const { tooltip, title, body } = getTooltipElements(root);
    if (!content || !tooltip || !title || !body) {
      return;
    }
    title.textContent = content.title;
    body.textContent = content.body;
    tooltip.classList.add("visible");
    tooltip.setAttribute("aria-hidden", "false");
    positionTooltip(root, target);
  }
  function hideTooltip(root) {
    const { tooltip } = getTooltipElements(root);
    if (!tooltip) {
      return;
    }
    tooltip.classList.remove("visible");
    tooltip.setAttribute("aria-hidden", "true");
  }
  function bindTooltipEvents(root, hoverTarget, anchorTarget, focusTarget, key) {
    hoverTarget.addEventListener("mouseenter", () => {
      showTooltip(root, anchorTarget, key);
    });
    hoverTarget.addEventListener("mouseleave", (event) => {
      if (event.relatedTarget instanceof Node && hoverTarget.contains(event.relatedTarget)) {
        return;
      }
      hideTooltip(root);
    });
    focusTarget.addEventListener("focus", () => {
      showTooltip(root, anchorTarget, key);
    });
    focusTarget.addEventListener("click", () => {
      showTooltip(root, anchorTarget, key);
    });
    focusTarget.addEventListener("blur", () => {
      hideTooltip(root);
    });
  }
  function initializeContextHelp(root) {
    root.querySelectorAll("[data-help-key]").forEach((element) => {
      const key = element.getAttribute("data-help-key");
      if (!key || !HELP_CONTENT[key]) {
        return;
      }
      const fieldContainer = element.closest(".field");
      const hoverTarget = fieldContainer ?? element;
      const anchorTarget = fieldContainer ?? element;
      bindTooltipEvents(root, hoverTarget, anchorTarget, element, key);
    });
    window.addEventListener("scroll", () => {
      hideTooltip(root);
    });
  }

  // src/ui/modes.js
  var MODE_DESCRIPTIONS = {
    rapido: "PM, gestor, analista de neg\xF3cio - 8 campos com defaults inteligentes",
    padrao: "Engenheiro, coordenador, analista s\xEAnior - faixas de incerteza p10/p90",
    avancado: "Data/ML Engineer, SRE, Arquitetura - Erlang C, entropia de Shannon"
  };
  var MODE_THEME_LABELS = {
    rapido: "R\xE1pido",
    padrao: "Padr\xE3o",
    avancado: "Avan\xE7ado"
  };
  var MODE_FEEDBACK = {
    rapido: {
      label: "Modo r\xE1pido",
      text: "Voc\xEA est\xE1 vendo s\xF3 os campos essenciais para uma leitura inicial."
    },
    padrao: {
      label: "Modo padr\xE3o",
      text: "Agora a interface libera campos extras de incerteza e revis\xE3o para uma an\xE1lise mais completa."
    },
    avancado: {
      label: "Modo avan\xE7ado",
      text: "Agora a interface exibe par\xE2metros operacionais t\xE9cnicos, como fila e capacidade de revis\xE3o."
    }
  };
  function applyMode(root, state2, mode) {
    state2.mode = mode;
    root.body?.setAttribute("data-mode", mode);
    root.querySelectorAll(".mode-btn").forEach((button) => {
      const isActive = button.dataset.mode === mode;
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
    const description = root.getElementById("mode-desc");
    if (description) {
      description.textContent = MODE_DESCRIPTIONS[mode];
    }
    const feedback = MODE_FEEDBACK[mode];
    const feedbackLabel = root.getElementById("mode-feedback-label");
    const feedbackText = root.getElementById("mode-feedback-text");
    if (feedbackLabel && feedbackText && feedback) {
      feedbackLabel.textContent = feedback.label;
      feedbackText.textContent = feedback.text;
    }
    const resultModeTag = root.getElementById("result-mode-tag");
    if (resultModeTag) {
      resultModeTag.textContent = MODE_THEME_LABELS[mode];
    }
    root.querySelectorAll(".standard-section").forEach((element) => {
      element.classList.toggle("visible", mode !== "rapido");
    });
    root.querySelectorAll(".advanced-section").forEach((element) => {
      element.classList.toggle("visible", mode === "avancado");
    });
  }

  // src/core/yaml-export.js
  function quote(value) {
    return `"${String(value).replaceAll('"', '\\"')}"`;
  }
  function formatScalar(value) {
    return typeof value === "number" ? `${value}` : String(value);
  }
  function exportScenarioYaml(input) {
    const lines = [
      `scenario_name: ${quote(input.scenario_name)}`,
      `severity_level: ${quote(input.severity_level)}`,
      `country: ${quote(input.country)}`,
      `worker_type: ${quote(input.worker_type)}`,
      "",
      `salary_annual_p50: ${formatScalar(input.salary_annual_p50)}`
    ];
    if (input.salary_annual_p10 !== void 0) {
      lines.push(`salary_annual_p10: ${formatScalar(input.salary_annual_p10)}`);
    }
    if (input.salary_annual_p90 !== void 0) {
      lines.push(`salary_annual_p90: ${formatScalar(input.salary_annual_p90)}`);
    }
    lines.push(`minutes_per_task: ${formatScalar(input.minutes_per_task)}`);
    lines.push("");
    lines.push("agent_cost_direct:");
    lines.push(`  p50: ${formatScalar(input.agent_cost_p50)}`);
    if (input.agent_cost_p10 !== void 0) {
      lines.push(`  p10: ${formatScalar(input.agent_cost_p10)}`);
    }
    if (input.agent_cost_p90 !== void 0) {
      lines.push(`  p90: ${formatScalar(input.agent_cost_p90)}`);
    }
    lines.push(`  source: ${input.agent_source}`);
    lines.push("");
    lines.push("error_observation:");
    lines.push(`  errors_observed: ${formatScalar(input.errors_observed)}`);
    lines.push(`  sample_size: ${formatScalar(input.sample_size)}`);
    lines.push("");
    lines.push(`failure_loss_p10: ${formatScalar(input.failure_loss_p10)}`);
    lines.push(`failure_loss_p50: ${formatScalar(input.failure_loss_p50)}`);
    lines.push(`failure_loss_p90: ${formatScalar(input.failure_loss_p90)}`);
    lines.push(`reversibility_p50: ${formatScalar(input.reversibility_p50)}`);
    lines.push("");
    lines.push(`monthly_volume: ${formatScalar(input.monthly_volume)}`);
    lines.push(`pct_requiring_review_p50: ${formatScalar(input.pct_requiring_review_p50)}`);
    if (input.review_minutes_per_task !== void 0) {
      lines.push(`review_minutes_per_task: ${formatScalar(input.review_minutes_per_task)}`);
    }
    if (input.review_capacity_monthly !== void 0) {
      lines.push(`review_capacity_monthly: ${formatScalar(input.review_capacity_monthly)}`);
    }
    if (input.waiting_cost_per_task !== void 0) {
      lines.push(`waiting_cost_per_task: ${formatScalar(input.waiting_cost_per_task)}`);
    }
    return `${lines.join("\n")}
`;
  }

  // src/ui/render.js
  var GAUGE_PATH_LENGTH = 164;
  var ANIMATION_DURATION_MS = 800;
  var GAUGE_ANIMATION_KEY = "__raveGaugeFrameId";
  var SEVERITY_GAUGE_COLORS = Object.freeze({
    S1: "#4ECDC4",
    S2: "#F7B731",
    S3: "#E8725A",
    S4: "#E84855"
  });
  function formatNumber(value, decimals = 2) {
    if (!Number.isFinite(value)) {
      return "\u221E";
    }
    return Math.abs(value) < 1e3 ? value.toFixed(decimals) : value.toFixed(0);
  }
  function currencySymbol(state2) {
    return CURRENCY_SYMBOLS[state2.country] ?? CURRENCY_SYMBOLS.BR;
  }
  function clearElement(element) {
    if (!element) {
      return;
    }
    element.replaceChildren();
  }
  function appendTextElement(root, parent, tagName, className, text) {
    const element = root.createElement(tagName);
    if (className) {
      element.className = className;
    }
    element.textContent = text;
    parent.appendChild(element);
    return element;
  }
  function renderDecisionBadge(root, variantClass, label) {
    const container = root.getElementById("decision-badge");
    if (!container) {
      return;
    }
    clearElement(container);
    appendTextElement(root, container, "span", `decision-badge ${variantClass}`, label);
  }
  function renderWorkerIndicatorNode(root, state2) {
    const labels = {
      employee: "CLT",
      contractor: "Terceiro",
      pj: "PJ",
      freelancer: "Freelancer"
    };
    const colors = {
      employee: "#90cdf4",
      contractor: "#6fcf97",
      pj: "var(--amber)",
      freelancer: "var(--amber)"
    };
    const indicator = root.getElementById("worker-type-indicator");
    if (!indicator) {
      return;
    }
    const label = labels[state2.workerType] ?? labels.employee;
    const color = colors[state2.workerType] ?? colors.employee;
    const multiplier = formatNumber(
      getLaborMultiplier({ workerType: state2.workerType, country: state2.country }),
      2
    );
    clearElement(indicator);
    const badge = appendTextElement(
      root,
      indicator,
      "span",
      "worker-indicator",
      `${label} x ${multiplier}`
    );
    badge.style.background = "rgba(255,255,255,0.07)";
    badge.style.color = color;
  }
  function renderBarChart(root, state2, result) {
    const chart = root.getElementById("bar-chart");
    if (!chart) {
      return;
    }
    const maxValue = Math.max(
      result.che_t,
      result.ca_t + result.cv_t + result.cfe_t + result.cg_t,
      1e-3
    );
    const symbol = currencySymbol(state2);
    const bars = [
      ["CHE_t humano", result.che_t, "fill-green"],
      ["CA_t agente", result.ca_t, "fill-red"],
      ["CV_t valida\xE7\xE3o", result.cv_t, "fill-amber"],
      ["CFE_t falha esp.", result.cfe_t, "fill-blue"],
      ["CG_t gargalo", result.cg_t, "fill-gray"]
    ];
    clearElement(chart);
    bars.forEach(([label, value, className]) => {
      const percentage = value / maxValue * 100;
      const item = appendTextElement(root, chart, "div", "bar-item", "");
      clearElement(item);
      const labelRow = appendTextElement(root, item, "div", "bar-label-row", "");
      clearElement(labelRow);
      appendTextElement(root, labelRow, "span", "", label);
      appendTextElement(root, labelRow, "span", "", `${symbol} ${formatNumber(value)}`);
      const track = appendTextElement(root, item, "div", "bar-track", "");
      clearElement(track);
      const fill = appendTextElement(root, track, "div", `bar-fill ${className}`, "");
      fill.style.width = `${percentage.toFixed(1)}%`;
    });
  }
  function shouldAnimateGauge() {
    if (typeof window === "undefined") {
      return false;
    }
    const userAgent = window.navigator?.userAgent ?? "";
    return !/HappyDOM/i.test(userAgent);
  }
  function severityGaugeColor(severity) {
    return SEVERITY_GAUGE_COLORS[severity] ?? SEVERITY_GAUGE_COLORS.S2;
  }
  function gaugeRatioFromIar(iar) {
    return Math.max(0, Math.min(iar * 60 / 100, 1));
  }
  function updateGaugeArc(root, severity, ratio, veto = false) {
    const fill = root.getElementById("iar-gauge-fill");
    const vetoLeft = root.getElementById("iar-veto-left");
    const vetoRight = root.getElementById("iar-veto-right");
    if (!fill || !vetoLeft || !vetoRight) {
      return;
    }
    fill.setAttribute("class", `iar-meter-fill ${severity.toLowerCase()}`);
    fill.style.strokeDasharray = String(GAUGE_PATH_LENGTH);
    fill.style.strokeDashoffset = veto ? String(GAUGE_PATH_LENGTH) : String(GAUGE_PATH_LENGTH * (1 - ratio));
    vetoLeft.hidden = !veto;
    vetoRight.hidden = !veto;
    vetoLeft.style.display = veto ? "block" : "none";
    vetoRight.style.display = veto ? "block" : "none";
    vetoLeft.style.visibility = veto ? "visible" : "hidden";
    vetoRight.style.visibility = veto ? "visible" : "hidden";
    vetoLeft.style.opacity = veto ? "1" : "0";
    vetoRight.style.opacity = veto ? "1" : "0";
  }
  function animateDisplayValue(root, text, numericValue, formatter, color, rawText, veto = false) {
    const display = root.getElementById("iar-display");
    const raw = root.getElementById("iar-raw");
    if (!display) {
      return;
    }
    if (typeof window !== "undefined") {
      const previousFrame = display[GAUGE_ANIMATION_KEY];
      if (typeof previousFrame === "number") {
        window.cancelAnimationFrame(previousFrame);
        display[GAUGE_ANIMATION_KEY] = null;
      }
    }
    display.style.color = color;
    if (raw) {
      raw.textContent = rawText;
    }
    if (veto || !shouldAnimateGauge()) {
      display.textContent = text;
      display.dataset.value = veto ? "0" : String(numericValue);
      return;
    }
    const startValue = Number.parseFloat(display.dataset.value ?? "0");
    const fromValue = Number.isFinite(startValue) ? startValue : 0;
    const startAt = window.performance.now();
    const step = (now) => {
      const progress = Math.min((now - startAt) / ANIMATION_DURATION_MS, 1);
      const eased = 1 - (1 - progress) ** 3;
      const currentValue = fromValue + (numericValue - fromValue) * eased;
      display.textContent = formatter(currentValue);
      if (progress < 1) {
        display[GAUGE_ANIMATION_KEY] = window.requestAnimationFrame(step);
        return;
      }
      display.textContent = text;
      display.dataset.value = String(numericValue);
      display[GAUGE_ANIMATION_KEY] = null;
    };
    display[GAUGE_ANIMATION_KEY] = window.requestAnimationFrame(step);
  }
  function renderErrorStats(root, stats) {
    root.getElementById("err-rate").textContent = `${(stats.observedRate * 100).toFixed(1)}%`;
    root.getElementById("err-posterior").textContent = `${(stats.posteriorRate * 100).toFixed(1)}%`;
    root.getElementById("err-std").textContent = `\xB1${(stats.std * 100).toFixed(1)}%`;
    root.getElementById("err-confidence").textContent = stats.confidenceLabel;
  }
  function renderVeto(root, state2) {
    const display = root.getElementById("iar-display");
    display.className = "iar-value veto";
    animateDisplayValue(
      root,
      "VETO",
      0,
      () => "VETO",
      severityGaugeColor("S4"),
      "IAR real bloqueado por severidade S4",
      true
    );
    root.getElementById("iar-sub").textContent = "S4: risco irrecuper\xE1vel - automa\xE7\xE3o proibida por design";
    renderDecisionBadge(root, "decision-veto", "N\xC3O AUTOMATIZAR");
    clearElement(root.getElementById("worker-type-indicator"));
    updateGaugeArc(root, "S4", 0, true);
    const governanceNotes = root.getElementById("gov-notes");
    if (governanceNotes) {
      renderGovernanceNotes(root, [
        {
          type: "warn",
          message: "Severidade S4: qualquer erro pode causar dano irrevers\xEDvel, legal ou de vida. O framework retorna VETO independente do IAR calculado."
        }
      ]);
    }
    renderComponents(root, state2, {
      che_t: 0,
      ca_t: 0,
      cv_t: 0,
      cfe_t: 0,
      cg_t: 0,
      denominator: 0
    });
  }
  function renderResults(root, state2, result) {
    const display = root.getElementById("iar-display");
    let displayClass = "neutral";
    let subtitle = "";
    let badgeVariant = "";
    let badgeLabel = "";
    if (result.iar > 2) {
      displayClass = "positive";
      subtitle = "Automa\xE7\xE3o economicamente muito vantajosa";
      badgeVariant = "decision-go";
      badgeLabel = "IMPLANTAR";
    } else if (result.iar > 1) {
      displayClass = "positive";
      subtitle = "Automa\xE7\xE3o vantajosa - monitoramento recomendado";
      badgeVariant = "decision-go";
      badgeLabel = "IMPLANTAR COM MONITORAMENTO";
    } else if (result.iar > 0.7) {
      displayClass = "neutral";
      subtitle = "Zona de incerteza - revisar premissas e expandir piloto";
      badgeVariant = "decision-conditional";
      badgeLabel = "PILOTAR E MEDIR";
    } else {
      displayClass = "negative";
      subtitle = "Humano \xE9 mais barato em valor esperado";
      badgeVariant = "decision-wait";
      badgeLabel = "N\xC3O IMPLANTAR AGORA";
    }
    if (state2.severity === "S3") {
      badgeVariant = "decision-review";
      badgeLabel = "REVIS\xC3O HUMANA OBRIGAT\xD3RIA";
      subtitle += " - S3 exige revis\xE3o humana em casos de alto impacto";
    }
    display.className = `iar-value ${displayClass}`;
    const gaugeColor = state2.severity === "S3" ? severityGaugeColor("S3") : state2.severity === "S2" ? severityGaugeColor("S2") : state2.severity === "S1" ? severityGaugeColor("S1") : severityGaugeColor("S4");
    const gaugeRatio = gaugeRatioFromIar(result.iar);
    const finalPercent = `${Math.round(gaugeRatio * 100)}%`;
    const finalIar = formatNumber(result.iar, 2);
    animateDisplayValue(
      root,
      finalPercent,
      gaugeRatio * 100,
      (value) => `${Math.round(value)}%`,
      gaugeColor,
      `IAR real ${finalIar}`
    );
    updateGaugeArc(root, state2.severity, gaugeRatio);
    root.getElementById("iar-sub").textContent = subtitle;
    renderDecisionBadge(root, badgeVariant, badgeLabel);
    renderWorkerIndicatorNode(root, state2);
    renderComponents(root, state2, result);
    renderBarChart(root, state2, result);
  }
  function renderComponents(root, state2, result) {
    const symbol = currencySymbol(state2);
    root.getElementById("che-val").textContent = `${symbol} ${formatNumber(result.che_t)}`;
    root.getElementById("ca-val").textContent = `${symbol} ${formatNumber(result.ca_t)}`;
    root.getElementById("cv-val").textContent = `${symbol} ${formatNumber(result.cv_t)}`;
    root.getElementById("cfe-val").textContent = `${symbol} ${formatNumber(result.cfe_t)}`;
    root.getElementById("cg-val").textContent = `${symbol} ${formatNumber(result.cg_t)}`;
    root.getElementById("denom-val").textContent = `${symbol} ${formatNumber(result.denominator)}`;
  }
  function renderGovernanceNotes(root, notes) {
    const container = root.getElementById("gov-notes");
    if (!container) {
      return;
    }
    clearElement(container);
    notes.forEach((note) => {
      const className = note.type === "info" ? "gov-note info" : "gov-note";
      appendTextElement(root, container, "div", className, note.message);
    });
  }
  function renderMonthlyImpact(root, state2, metrics) {
    const symbol = currencySymbol(state2);
    const monthlySave = (metrics.che_t - metrics.ca_t - metrics.cv_t) * metrics.monthlyVolume;
    const monthlyAgent = (metrics.ca_t + metrics.cv_t) * metrics.monthlyVolume;
    const container = root.getElementById("monthly-impact");
    container.style.display = "block";
    root.getElementById("monthly-save").textContent = `${symbol} ${Math.abs(monthlySave).toFixed(0)} ${monthlySave >= 0 ? "(ganho)" : "(perda)"}`;
    root.getElementById("monthly-agent").textContent = `${symbol} ${monthlyAgent.toFixed(0)}`;
  }
  function renderYamlPreview(root, input) {
    root.getElementById("yaml-body").textContent = exportScenarioYaml(input);
  }

  // src/ui/severity.js
  var SEVERITY_FEEDBACK = {
    S1: {
      title: "Severidade S1 ativa",
      text: "Baixo impacto: o principal foco ainda \xE9 custo e efici\xEAncia, com pouco risco residual."
    },
    S2: {
      title: "Severidade S2 ativa",
      text: "Impacto moderado: a automa\xE7\xE3o continua poss\xEDvel, mas acompanhamento e revis\xE3o ganham mais peso."
    },
    S3: {
      title: "Severidade S3 ativa",
      text: "Alto impacto: o c\xE1lculo continua, mas a recomenda\xE7\xE3o precisa incluir revis\xE3o humana obrigat\xF3ria."
    },
    S4: {
      title: "Severidade S4 ativa",
      text: "Veto de autonomia: mesmo com boa economia, o sistema deve bloquear automa\xE7\xE3o aut\xF4noma plena."
    }
  };
  function applySeverity(root, state2, severity) {
    state2.severity = severity;
    root.querySelectorAll(".sev-card").forEach((card) => {
      const isActive = card.classList.contains(severity.toLowerCase());
      card.classList.toggle("active", isActive);
      card.setAttribute("aria-checked", isActive ? "true" : "false");
      card.setAttribute("tabindex", isActive ? "0" : "-1");
    });
    const feedback = root.getElementById("severity-feedback");
    const title = root.getElementById("severity-feedback-title");
    const text = root.getElementById("severity-feedback-text");
    const content = SEVERITY_FEEDBACK[severity];
    if (feedback && title && text && content) {
      feedback.className = `severity-feedback ${severity.toLowerCase()}`;
      title.textContent = content.title;
      text.textContent = content.text;
    }
  }

  // src/ui/worker-type.js
  var WORKER_NOTES = {
    employee: {
      icon: "Aviso",
      title: "Sal\xE1rio bruto anual",
      hint: "BRL/ano - estimativa central. Com encargos CLT, custo real \u2248 2x esse valor.",
      message: "Encargos aplicados (BR: x2.0 - FGTS, 13\xBA, f\xE9rias, INSS). Informe apenas o sal\xE1rio bruto."
    },
    contractor: {
      icon: "OK",
      title: "Valor do contrato anual",
      hint: "BRL/ano - custo direto contratado. Sem encargos. Multiplicador = 1.0.",
      message: "Terceiro: sem encargos trabalhistas. Multiplicador = 1.0. Informe o valor do contrato anual."
    },
    pj: {
      icon: "OK",
      title: "Valor faturado anual (PJ)",
      hint: "BRL/ano - faturamento anual da PJ. Sem encargos trabalhistas.",
      message: "PJ/Freelancer: sem encargos. Multiplicador = 1.0. Informe o valor faturado anual."
    },
    freelancer: {
      icon: "OK",
      title: "Valor faturado anual (PJ)",
      hint: "BRL/ano - faturamento anual da PJ. Sem encargos trabalhistas.",
      message: "PJ/Freelancer: sem encargos. Multiplicador = 1.0. Informe o valor faturado anual."
    }
  };
  function applyWorkerType(root, state2, workerType) {
    state2.workerType = workerType;
    root.querySelectorAll(".worker-btn").forEach((button) => {
      const isActive = button.classList.contains(workerType);
      button.classList.toggle("active", isActive);
      button.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
    const noteData = WORKER_NOTES[workerType] ?? WORKER_NOTES.employee;
    const note = root.getElementById("worker-note");
    const salaryLabel = root.getElementById("salary-label");
    const salaryHint = root.getElementById("salary-hint");
    if (note) {
      note.className = `worker-note ${workerType}`;
      note.replaceChildren();
      const icon = root.createElement("span");
      icon.textContent = noteData.icon;
      const message = root.createElement("span");
      message.textContent = noteData.message;
      note.append(icon, message);
    }
    if (salaryLabel) {
      salaryLabel.textContent = noteData.title;
    }
    if (salaryHint) {
      salaryHint.textContent = noteData.hint;
    }
  }

  // src/main.js
  var state = {
    mode: "rapido",
    severity: "S2",
    workerType: "employee",
    country: "BR"
  };
  function buildGovernanceNotes(values) {
    const notes = [];
    if (values.severity === "S3") {
      notes.push({
        type: "warn",
        message: "S3: revis\xE3o humana obrigat\xF3ria nos casos de alto impacto."
      });
    }
    if (values.workerType !== "employee") {
      notes.push({
        type: "info",
        message: `V\xEDnculo ${values.workerType}: sem encargos trabalhistas. Multiplicador = 1.0.`
      });
    }
    if (values.errorsObserved > 0 && values.sampleSize < 30) {
      notes.push({
        type: "warn",
        message: "Amostra pequena (n<30): a incerteza sobre taxa de erro \xE9 alta. Amplie o piloto."
      });
    }
    if (values.agentSource === "unknown") {
      notes.push({
        type: "warn",
        message: "Custo do agente marcado como desconhecido: a incerteza operacional ainda \xE9 alta."
      });
    }
    if (values.mode === "avancado") {
      notes.push({
        type: "info",
        message: "Os campos de Erlang C j\xE1 est\xE3o expostos na interface; a aproxima\xE7\xE3o linear de gargalo continua ativa nesta vers\xE3o do frontend."
      });
    }
    return notes;
  }
  function updateErrorStats() {
    const values = readFormValues(document, state);
    const posterior = getErrorPosterior({
      errorsObserved: values.errorsObserved,
      sampleSize: values.sampleSize
    });
    renderErrorStats(document, {
      observedRate: values.errorsObserved / values.sampleSize,
      posteriorRate: posterior.mean,
      std: posterior.std,
      confidenceLabel: values.sampleSize >= 100 ? "Alta" : values.sampleSize >= 40 ? "M\xE9dia" : "Baixa"
    });
  }
  function recalculate() {
    const values = readFormValues(document, state);
    state.country = values.country;
    applyFilledState(document);
    updateErrorStats();
    const che_t = calcCHE_t(values);
    const ca_t = calcCA_t(values);
    const cv_t = calcCV_t(values);
    const cfe_t = calcCFE_t(values);
    const cg_t = calcCG_t(values);
    const denominator = ca_t + cv_t + cfe_t + cg_t;
    renderYamlPreview(document, {
      scenario_name: values.scenarioName,
      severity_level: values.severity,
      country: values.country,
      worker_type: values.workerType,
      salary_annual_p50: values.salary,
      salary_annual_p10: values.mode !== "rapido" ? values.salaryP10 : void 0,
      salary_annual_p90: values.mode !== "rapido" ? values.salaryP90 : void 0,
      minutes_per_task: values.minutesPerTask,
      agent_cost_p50: values.agentCostDirect,
      agent_cost_p10: values.mode !== "rapido" ? values.agentCostP10 : void 0,
      agent_cost_p90: values.mode !== "rapido" ? values.agentCostP90 : void 0,
      agent_source: values.agentSource,
      errors_observed: values.errorsObserved,
      sample_size: values.sampleSize,
      failure_loss_p10: values.failureLossP10,
      failure_loss_p50: values.failureLoss,
      failure_loss_p90: values.failureLossP90,
      reversibility_p50: values.reversibility,
      monthly_volume: values.monthlyVolume,
      pct_requiring_review_p50: values.pctReview,
      review_minutes_per_task: values.mode !== "rapido" ? values.reviewMinutesPerTask : void 0,
      review_capacity_monthly: values.reviewCapacityMonthly ?? void 0,
      waiting_cost_per_task: values.mode !== "rapido" ? values.waitingCostPerTask : void 0
    });
    if (values.severity === "S4") {
      renderVeto(document, state);
      return;
    }
    const iar = calcIAR({ che_t, ca_t, cv_t, cfe_t, cg_t });
    classifyDecision({ severity: values.severity, iar });
    renderResults(document, state, {
      iar,
      che_t,
      ca_t,
      cv_t,
      cfe_t,
      cg_t,
      denominator
    });
    renderGovernanceNotes(document, buildGovernanceNotes(values));
    renderMonthlyImpact(document, state, {
      che_t,
      ca_t,
      cv_t,
      monthlyVolume: values.monthlyVolume
    });
  }
  function copyYaml() {
    const text = document.getElementById("yaml-body")?.textContent ?? "";
    navigator.clipboard.writeText(text).then(() => {
      const button = document.querySelector(".yaml-copy");
      if (!button) {
        return;
      }
      button.textContent = "copiado!";
      window.setTimeout(() => {
        button.textContent = "copiar";
      }, 2e3);
    });
  }
  window.setMode = (mode) => {
    applyMode(document, state, mode);
    recalculate();
  };
  window.setSeverity = (severity) => {
    applySeverity(document, state, severity);
    recalculate();
  };
  window.setWorkerType = (workerType) => {
    applyWorkerType(document, state, workerType);
    recalculate();
  };
  window.updateErrorCalc = () => {
    updateErrorStats();
  };
  window.calculate = () => {
    recalculate();
  };
  window.copyYaml = () => {
    copyYaml();
  };
  window.resetForm = () => {
    resetForm(document, state, {
      applyMode,
      applySeverity,
      applyWorkerType,
      recalculate
    });
  };
  applyWorkerType(document, state, "employee");
  applySeverity(document, state, "S2");
  applyMode(document, state, "rapido");
  initializeAccessibility(document, state);
  bindForm(document, state, {
    applyMode,
    applySeverity,
    applyWorkerType,
    recalculate,
    copyYaml
  });
  initializeContextHelp(document);
  recalculate();
})();
