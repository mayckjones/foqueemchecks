// ===========================
// DATA MODEL
// ===========================
const STORAGE_KEY = 'focusOrganizerState';
const FOCUS_HANDOFF_KEY = 'focusAppState';
const RECURRENCE = window.FocusRecurrence;
const MY_DAY_BLOCK_ID = 'my-day';
// Apenas a faixa central da tarefa aceita a conversão em subtarefa. As bordas
// continuam livres para facilitar a reordenação por arrastar e soltar.
const SUBTASK_DROP_ZONE_RATIO = 0.20;
const BLOCK_DRAG_SCROLL_EDGE = 120;
const BLOCK_DRAG_SCROLL_MAX_SPEED_UP = 24;
const BLOCK_DRAG_SCROLL_MAX_SPEED_DOWN = 42;
const BLOCK_DROP_DIRECTIONAL_THRESHOLD = 0.35;
const BLOCK_DRAG_WHEEL_SPEED_DOWN = 3;
const BLOCK_DRAG_WHEEL_SPEED_UP = 3;

const DAY_CONFIG = {
    hoje:    { label: 'Hoje',    color: 'var(--status-today)',    bg: 'rgba(37,99,235,0.12)' },
    amanha:  { label: 'Amanhã',  color: 'var(--status-tomorrow)', bg: 'rgba(249,115,22,0.12)' },
    segunda: { label: 'Segunda', color: 'var(--day-seg)', bg: 'rgba(20,184,166,0.12)' },
    terca:   { label: 'Terça',   color: 'var(--day-ter)', bg: 'rgba(139,92,246,0.12)' },
    quarta:  { label: 'Quarta',  color: 'var(--day-qua)', bg: 'rgba(34,197,94,0.12)' },
    quinta:  { label: 'Quinta',  color: 'var(--day-qui)', bg: 'rgba(219,39,119,0.12)' },
    sexta:   { label: 'Sexta',   color: 'var(--day-sex)', bg: 'rgba(14,165,233,0.12)' },
    sabado:  { label: 'Sábado',  color: 'var(--day-sab)', bg: 'rgba(161,98,7,0.12)' },
    domingo: { label: 'Domingo', color: 'var(--day-dom)', bg: 'rgba(132,204,22,0.12)' },
};

const DEFAULT_BLOCKS = [
    { id: MY_DAY_BLOCK_ID, title: 'Meu dia',       colorVar: 'important', tasks: [], specialType: 'my-day' },
    { id: genId(), title: 'Urgente',        colorVar: 'urgent',    tasks: [] },
    { id: genId(), title: 'Importante',     colorVar: 'important', tasks: [] },
    { id: genId(), title: 'Pode esperar',   colorVar: 'canwait',   tasks: [] },
    { id: genId(), title: 'Tarefas rÃ¡pidas', colorVar: 'quick',    tasks: [] },
];

const BLOCK_COLORS = ['urgent', 'important', 'canwait', 'quick', 'blue', 'teal', 'pink', 'gray', 'yellow', 'indigo'];
// Cores livres para marcar tarefas (sem significado fixo). Usam as mesmas variáveis das cores de bloco.
const TASK_COLORS = ['urgent', 'important', 'yellow', 'canwait', 'teal', 'blue', 'quick', 'pink'];
// Alvo com flecha: mesmo ícone do botão "Modo Foco" do cabeçalho.
const FOCUS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="13" r="9"></circle><circle cx="11" cy="13" r="5"></circle><circle cx="11" cy="13" r="1" fill="currentColor"></circle><path d="M11 13l5.5-5.5"></path><path d="M16 8V4.5L19 1.5v3.5h3.5L19.5 8z" fill="currentColor" stroke-width="1.5"></path></svg>';
const BELL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>';
const NOTE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="13" y2="17"></line></svg>';
const LOCK_ICON_CLOSED = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';
const LOCK_ICON_OPEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 7.75-1.4"></path></svg>';
let nextColorIndex = 0;

let state = {
    inbox: [],
    blocks: [],
    deletedItems: [],
    activeFilter: 'all',
    searchQuery: '',
    filterOrder: [],
    weekdayOrder: [],
    collapsedCompletedSections: [],
    hiddenBlockIds: [],
    // Ordem das séries repetitivas "em sequência" (seriesId). Posição = índice + 1.
    recurrenceSequence: [],
    // Pastas que agrupam os blocos ({ id, name, goal }). "Meu dia" aparece em todas.
    folders: [],
    activeFolderId: null,
};

const DEFAULT_FILTER_ORDER = ['all', 'important', 'atrasadas', 'hoje', 'amanha', 'weekdays', 'futuras'];
const DEFAULT_WEEKDAY_ORDER = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];

function normalizeFilterOrders(source) {
    const normalize = (value, defaults) => [...new Set([...(Array.isArray(value) ? value : []), ...defaults].filter(id => defaults.includes(id)))];
    state.filterOrder = normalize(source?.filterOrder, DEFAULT_FILTER_ORDER);
    state.weekdayOrder = normalize(source?.weekdayOrder, DEFAULT_WEEKDAY_ORDER);
}

let dragData = null; // { taskId, sourceType: 'inbox'|'block', sourceBlockId? }
let pendingDrop = null;
let blockDragPointer = null;
let blockDragScrollFrame = null;
let blockPointerDrag = null;
let recurrenceWakeTimer = null;
let dateRefreshTimer = null;
const collapsedCompletedSections = new Set();

function normalizeHiddenBlockIds(source) {
    const validIds = new Set(state.blocks.map(block => block.id));
    const normalized = [...new Set(
        (Array.isArray(source?.hiddenBlockIds) ? source.hiddenBlockIds : [])
            .filter(id => typeof id === 'string' && validIds.has(id))
    )];
    const changed = JSON.stringify(state.hiddenBlockIds || []) !== JSON.stringify(normalized);
    state.hiddenBlockIds = normalized;
    return changed;
}

function isBlockHidden(block) {
    return Boolean(block && state.hiddenBlockIds.includes(block.id));
}

function restoreCollapsedCompletedSections(source) {
    const savedSections = Array.isArray(source?.collapsedCompletedSections)
        ? source.collapsedCompletedSections.filter(key => typeof key === 'string')
        : [];
    state.collapsedCompletedSections = [...new Set(savedSections)];
    collapsedCompletedSections.clear();
    state.collapsedCompletedSections.forEach(key => collapsedCompletedSections.add(key));
}

function saveCollapsedCompletedSections() {
    state.collapsedCompletedSections = [...collapsedCompletedSections];
    saveState();
}

function previewDrop(container, before, indicator, after = false) {
    document.querySelectorAll('.drop-before, .drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
    document.querySelectorAll('.block-swap-target').forEach(el => el.classList.remove('block-swap-target'));
    pendingDrop = { container, before };
    if (indicator) indicator.classList.add(after ? 'drop-after' : 'drop-before');
}

function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function captureLayout(selector) {
    const positions = new Map();
    if (prefersReducedMotion()) return positions;
    document.querySelectorAll(selector).forEach(element => {
        positions.set(element, element.getBoundingClientRect());
    });
    return positions;
}

function animateLayoutFrom(positions) {
    if (positions.size === 0) return;
    requestAnimationFrame(() => {
        positions.forEach((before, element) => {
            if (!element.isConnected || typeof element.animate !== 'function') return;
            const after = element.getBoundingClientRect();
            const deltaX = before.left - after.left;
            const deltaY = before.top - after.top;
            if (Math.abs(deltaX) < 1 && Math.abs(deltaY) < 1) return;
            element.animate(
                [
                    { transform: `translate(${deltaX}px, ${deltaY}px)` },
                    { transform: 'translate(0, 0)' }
                ],
                { duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }
            );
        });
    });
}

function commitDrop(e) {
    if (!dragData || !pendingDrop) return;
    e.preventDefault();
    e.stopPropagation();
    const positions = captureLayout(dragData.blockId ? '.block-card:not([hidden])' : '.task-card:not(.hidden-by-filter)');
    const dragging = document.querySelector(dragData.blockId ? '.dragging-block' : '.dragging');
    const { container, before, swapWith } = pendingDrop;
    const blockOrderBefore = dragData.blockId ? [...container.querySelectorAll(':scope > .block-card')] : null;
    if (dragging && swapWith && swapWith !== dragging) {
        const placeholder = document.createComment('block-swap');
        container.replaceChild(placeholder, dragging);
        container.replaceChild(dragging, swapWith);
        container.replaceChild(swapWith, placeholder);
    } else if (dragging && before !== dragging) {
        container.insertBefore(dragging, before || null);
    }
    if (blockOrderBefore) keepLockedBlocksInPlace(container, blockOrderBefore);
    clearAllDragOver();
    animateLayoutFrom(positions);
}

// Blocos com cadeado ficam na mesma posição da grade; os demais se reorganizam ao redor deles.
function keepLockedBlocksInPlace(container, previousOrder) {
    const lockedSlots = new Map();
    previousOrder.forEach((element, index) => {
        if (element.classList.contains('block-locked')) lockedSlots.set(index, element);
    });
    if (lockedSlots.size === 0) return;

    const currentOrder = [...container.querySelectorAll(':scope > .block-card')];
    if (currentOrder.length !== previousOrder.length) return;
    const movable = currentOrder.filter(element => !element.classList.contains('block-locked'));
    const finalOrder = previousOrder.map((_, index) => lockedSlots.get(index) || movable.shift());
    const reference = currentOrder[currentOrder.length - 1].nextSibling;
    finalOrder.forEach(element => container.insertBefore(element, reference));
}

function clearTaskConversionTargets() {
    document.querySelectorAll('.task-convert-target, .task-convert-unavailable')
        .forEach(card => card.classList.remove('task-convert-target', 'task-convert-unavailable'));
}

function canConvertTaskToSubtask(sourceTask, targetTask) {
    return sourceTask && targetTask && sourceTask.id !== targetTask.id && (!sourceTask.subtasks || sourceTask.subtasks.length === 0);
}

function convertTaskToSubtask(sourceTaskId, targetTask) {
    const sourceLocation = findTaskLocation(sourceTaskId);
    const sourceTask = getTaskById(sourceTaskId);
    if (!canConvertTaskToSubtask(sourceTask, targetTask)) return false;

    if (!targetTask.subtasks) targetTask.subtasks = [];
    targetTask.subtasks.push({
        id: sourceTask.id,
        text: normalizeTaskText(sourceTask.text),
        completed: sourceTask.completed
    });
    removeTaskFromSource(sourceTask.id);
    saveState();
    refreshTaskContainerState(sourceLocation);
    refreshTaskCard(targetTask);

    const removedFields = ['a data'];
    if (sourceTask.important) removedFields.push('a importÃ¢ncia');
    if (sourceTask.recurrence) removedFields.push('a repetição');
    showToast(`Tarefa convertida em subtarefa. Foi removida ${removedFields.join(' e ')}.`);
    return true;
}

// ===========================
// UTILITIES
// ===========================
function genId() {
    return 'id_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}

function normalizeTaskText(text) {
    return String(text || '').trim().replace(/\p{L}/u, letter => letter.toLocaleUpperCase('pt-BR'));
}

function autoResizeTextArea(element) {
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
}

function createTask(text) {
    return {
        id: genId(),
        text: normalizeTaskText(text),
        completed: false,
        important: false,
        days: [],
        subtasks: [],
        recurrence: null,
        createdAt: new Date().toISOString(),
    };
}

function isMyDayBlock(block) {
    return Boolean(block && (block.id === MY_DAY_BLOCK_ID || block.specialType === 'my-day'));
}

function ensureMyDayBlock() {
    if (!Array.isArray(state.blocks)) {
        state.blocks = [];
    }
    let myDayBlock = state.blocks.find(isMyDayBlock);
    let changed = false;
    if (!myDayBlock) {
        myDayBlock = {
            id: MY_DAY_BLOCK_ID,
            title: 'Meu dia',
            colorVar: 'important',
            tasks: [],
            specialType: 'my-day',
        };
        state.blocks.unshift(myDayBlock);
        return true;
    }
    if (myDayBlock.specialType !== 'my-day') { myDayBlock.specialType = 'my-day'; changed = true; }
    if (myDayBlock.title !== 'Meu dia') { myDayBlock.title = 'Meu dia'; changed = true; }
    if (!Array.isArray(myDayBlock.tasks)) { myDayBlock.tasks = []; changed = true; }
    const otherBlocks = state.blocks.filter(block => block !== myDayBlock);
    if (state.blocks[0] !== myDayBlock) {
        state.blocks = [myDayBlock, ...otherBlocks];
        changed = true;
    }
    return changed;
}

function setTaskDate(task, date = RECURRENCE.today()) {
    const category = getCategoryForDate(date);
    task.days = [category, date].filter(Boolean);
}

function normalizeTaskDates(task) {
    if (!task || !Array.isArray(task.days)) return false;
    const exactDate = getTaskExactDate(task);
    const legacyCategory = task.days.find(day => Object.prototype.hasOwnProperty.call(DAY_CONFIG, day));
    let normalizedDays = [];
    if (exactDate) {
        normalizedDays = [getCategoryForDate(exactDate), exactDate].filter(Boolean);
    } else if (legacyCategory) {
        const derivedDate = getDateForKey(legacyCategory);
        normalizedDays = [getCategoryForDate(derivedDate), derivedDate].filter(Boolean);
    }
    if (JSON.stringify(task.days) === JSON.stringify(normalizedDays)) return false;
    task.days = normalizedDays;
    return true;
}

function normalizeOrganizerTaskDates() {
    let changed = false;
    state.inbox.forEach(task => { changed = normalizeTaskDates(task) || changed; });
    state.blocks.forEach(block => (block.tasks || []).forEach(task => {
        changed = normalizeTaskDates(task) || changed;
    }));
    return changed;
}

function assignTaskToMyDay(task) {
    setTaskDate(task);
}

function getTaskExactDate(task) {
    return (task.days || []).find(day => RECURRENCE.parseLocalDate(day)) || null;
}

function getRecurrenceSeriesId(task) {
    return task.recurrence?.seriesId || `series_${task.id || genId()}`;
}

function ensureRecurringTaskSchedule(task, referenceDate = RECURRENCE.today()) {
    const recurrence = RECURRENCE.normalize(task.recurrence);
    if (!task.completed || !recurrence || recurrence.nextDate || recurrence.spawnedTaskId) return false;
    const anchorDate = getTaskExactDate(task) || referenceDate;
    task.recurrence = {
        ...RECURRENCE.configOnly(recurrence),
        seriesId: recurrence.seriesId || getRecurrenceSeriesId(task),
        nextDate: RECURRENCE.getNextDate(anchorDate, recurrence, referenceDate),
    };
    if (!task.completedAt) task.completedAt = new Date().toISOString();
    return true;
}

function normalizeTaskShape(task) {
    if (!task || typeof task !== 'object') return false;
    let changed = false;
    if (!Array.isArray(task.days)) { task.days = []; changed = true; }
    if (!Array.isArray(task.subtasks)) { task.subtasks = []; changed = true; }
    if (typeof task.important !== 'boolean') { task.important = false; changed = true; }
    if ('color' in task && !TASK_COLORS.includes(task.color)) { delete task.color; changed = true; }
    if ('locked' in task && task.locked !== true) { delete task.locked; changed = true; }
    if ('reminder' in task && !parseReminder(task.reminder)) { delete task.reminder; delete task.reminderNotified; changed = true; }
    if ('note' in task && (typeof task.note !== 'string' || !task.note)) { delete task.note; changed = true; }
    task.subtasks.forEach(subtask => {
        if (!subtask || typeof subtask !== 'object') return;
        if ('color' in subtask && !TASK_COLORS.includes(subtask.color)) { delete subtask.color; changed = true; }
        if ('important' in subtask && subtask.important !== true) { delete subtask.important; changed = true; }
        if ('days' in subtask && !Array.isArray(subtask.days)) { delete subtask.days; changed = true; }
    });
    const normalizedRecurrence = RECURRENCE.normalize(task.recurrence);
    if (task.recurrence && !normalizedRecurrence) { task.recurrence = null; changed = true; }
    if (normalizedRecurrence && JSON.stringify(normalizedRecurrence) !== JSON.stringify(task.recurrence)) {
        task.recurrence = normalizedRecurrence;
        changed = true;
    }
    const recurrenceChanged = ensureRecurringTaskSchedule(task);
    const datesChanged = normalizeTaskDates(task);
    return recurrenceChanged || datesChanged || changed;
}

function normalizeOrganizerTasks() {
    let changed = false;
    state.inbox.forEach(task => { changed = normalizeTaskShape(task) || changed; });
    state.blocks.forEach(block => {
        if (!Array.isArray(block.tasks)) { block.tasks = []; changed = true; }
        if ('locked' in block && (block.locked !== true || isMyDayBlock(block))) { delete block.locked; changed = true; }
        block.tasks.forEach(task => { changed = normalizeTaskShape(task) || changed; });
    });
    return changed;
}

function setTaskCompleted(task, completed) {
    task.completed = completed;
    if (completed) {
        task.completedAt = new Date().toISOString();
        ensureRecurringTaskSchedule(task);
    } else {
        delete task.completedAt;
        if (task.recurrence && !task.recurrence.spawnedTaskId) delete task.recurrence.nextDate;
    }
    scheduleRecurrenceWakeUp();
}

function buildRecurringOccurrence(task, dueDate) {
    const recurrence = RECURRENCE.normalize(task.recurrence);
    const seriesId = recurrence.seriesId || getRecurrenceSeriesId(task);
    const safeSeriesId = seriesId.replace(/[^a-zA-Z0-9_-]/g, '');
    const occurrence = createTask(task.text);
    occurrence.id = `rec_${safeSeriesId}_${dueDate.replaceAll('-', '')}`;
    occurrence.important = Boolean(task.important);
    if (TASK_COLORS.includes(task.color)) occurrence.color = task.color;
    if (task.locked === true) occurrence.locked = true;
    occurrence.days = [getCategoryForDate(dueDate), dueDate].filter(Boolean);
    occurrence.subtasks = (task.subtasks || []).map(subtask => ({
        ...subtask,
        id: genId(),
        completed: false,
    }));
    occurrence.recurrence = {
        ...RECURRENCE.configOnly(recurrence),
        seriesId,
    };
    return occurrence;
}

// ===========================
// SEQUÊNCIA DE TAREFAS REPETITIVAS
// ===========================
function getAllTasks() {
    return [...state.inbox, ...state.blocks.flatMap(block => block.tasks || [])];
}

function getTaskSeriesId(task) {
    const seriesId = task?.recurrence?.seriesId;
    return typeof seriesId === 'string' && seriesId ? seriesId : null;
}

// Uma série está ativa enquanto existir a ocorrência "atual" (com repetição e ainda não substituída).
function getActiveSeriesHeads() {
    const heads = new Map();
    getAllTasks().forEach(task => {
        const recurrence = RECURRENCE.normalize(task.recurrence);
        if (!recurrence?.seriesId || recurrence.spawnedTaskId) return;
        heads.set(recurrence.seriesId, task);
    });
    return heads;
}

// Ocorrência atual de uma repetitiva: se for apagada, a repetição acaba.
// (As cópias antigas já substituídas têm spawnedTaskId e podem ser apagadas sem efeito.)
function isActiveRecurrenceHead(task) {
    const recurrence = RECURRENCE.normalize(task?.recurrence);
    return Boolean(recurrence && !recurrence.spawnedTaskId);
}

// Blocos que estão mostrando a aba "Sequência" (preferência da sessão).
const sequenceViewBlockIds = new Set();

function getSequencedHeads(tasks) {
    return tasks
        .filter(task => isActiveRecurrenceHead(task) && getSequencePosition(getTaskSeriesId(task)) > 0)
        .sort((a, b) => getSequencePosition(getTaskSeriesId(a)) - getSequencePosition(getTaskSeriesId(b)));
}

function isBlockInSequenceView(blockId) {
    return Boolean(blockId && sequenceViewBlockIds.has(blockId));
}

function pruneRecurrenceSequence() {
    const current = Array.isArray(state.recurrenceSequence) ? state.recurrenceSequence : [];
    const heads = getActiveSeriesHeads();
    const pruned = [...new Set(current.filter(id => typeof id === 'string' && heads.has(id)))];
    const changed = !Array.isArray(state.recurrenceSequence) || pruned.length !== state.recurrenceSequence.length;
    state.recurrenceSequence = pruned;
    return changed;
}

function getSequencePosition(seriesId) {
    if (!seriesId || !Array.isArray(state.recurrenceSequence)) return 0;
    return state.recurrenceSequence.indexOf(seriesId) + 1;
}

function getLeadingTitleNumber(text) {
    const match = String(text || '').trim().match(/^(\d+)/);
    return match ? Number.parseInt(match[1], 10) : null;
}

// Sugere a posição de quem entra agora: se o título começa com número (ex.: "4 - ..."),
// encaixa entre as outras pelo número; senão, vai para o fim da fila.
function suggestSequencePosition(task) {
    const others = state.recurrenceSequence.filter(id => id !== getTaskSeriesId(task));
    const ownNumber = getLeadingTitleNumber(task.text);
    if (ownNumber === null) return others.length + 1;
    const heads = getActiveSeriesHeads();
    const index = others.findIndex(id => {
        const otherNumber = getLeadingTitleNumber(heads.get(id)?.text);
        return otherNumber !== null && otherNumber > ownNumber;
    });
    return index === -1 ? others.length + 1 : index + 1;
}

// position: número (1..N) para entrar/mover na sequência, ou null para sair dela.
function setSeriesSequencePosition(seriesId, position) {
    if (!seriesId) return;
    const others = state.recurrenceSequence.filter(id => id !== seriesId);
    if (position !== null) {
        const index = Math.min(others.length, Math.max(0, Math.round(position) - 1));
        others.splice(index, 0, seriesId);
    }
    state.recurrenceSequence = others;
}

function updateSequenceChips() {
    document.querySelectorAll('.sequence-chip[data-series-id]').forEach(chip => {
        const position = getSequencePosition(chip.dataset.seriesId);
        if (position) {
            chip.textContent = `#${position}`;
            chip.title = `Posição ${position} na sequência — clique para alterar`;
        } else {
            chip.remove();
        }
    });
}

// Coloca no topo da lista as tarefas da sequência (novas e pendentes), na ordem definida.
function placeOccurrencesInSequence(tasks, newOccurrences) {
    const isPendingSequenced = task => !task.completed && getSequencePosition(getTaskSeriesId(task)) > 0;
    const newSequenced = newOccurrences.filter(isPendingSequenced);
    const newOthers = newOccurrences.filter(task => !newSequenced.includes(task));
    if (newSequenced.length === 0) {
        tasks.unshift(...newOccurrences);
        return;
    }
    const existingSequenced = tasks.filter(isPendingSequenced);
    const rest = tasks.filter(task => !existingSequenced.includes(task));
    const ordered = [...existingSequenced, ...newSequenced]
        .map((task, index) => ({ task, index }))
        .sort((a, b) => (getSequencePosition(getTaskSeriesId(a.task)) - getSequencePosition(getTaskSeriesId(b.task))) || (a.index - b.index))
        .map(item => item.task);
    tasks.splice(0, tasks.length, ...ordered, ...newOthers, ...rest);
}

function materializeDueRecurrences() {
    const today = RECURRENCE.today();
    let createdCount = 0;
    const collections = [state.inbox, ...state.blocks.map(block => block.tasks)];

    collections.forEach(tasks => {
        const occurrencesToAdd = [];
        [...tasks].forEach(task => {
            const recurrence = RECURRENCE.normalize(task.recurrence);
            if (!task.completed || !recurrence?.nextDate || recurrence.spawnedTaskId || recurrence.nextDate > today) return;

            const occurrence = buildRecurringOccurrence(task, recurrence.nextDate);
            const existing = getTaskById(occurrence.id);
            if (!existing) {
                occurrencesToAdd.push(occurrence);
            }
            task.recurrence = { ...recurrence, spawnedTaskId: occurrence.id };
        });
        if (occurrencesToAdd.length > 0) {
            placeOccurrencesInSequence(tasks, occurrencesToAdd);
            createdCount += occurrencesToAdd.length;
        }
    });

    return createdCount;
}

function scheduleRecurrenceWakeUp() {
    window.clearTimeout(recurrenceWakeTimer);
    recurrenceWakeTimer = null;
    const scheduledDates = [];
    const collect = task => {
        const recurrence = RECURRENCE.normalize(task.recurrence);
        if (task.completed && recurrence?.nextDate && !recurrence.spawnedTaskId) scheduledDates.push(recurrence.nextDate);
    };
    state.inbox.forEach(collect);
    state.blocks.forEach(block => block.tasks.forEach(collect));
    if (scheduledDates.length === 0) return;

    scheduledDates.sort();
    const nextDate = RECURRENCE.parseLocalDate(scheduledDates[0]);
    const delay = Math.max(100, nextDate.getTime() - Date.now() + 1000);
    recurrenceWakeTimer = window.setTimeout(runRecurrenceActivation, Math.min(delay, 2147483647));
}

function runRecurrenceActivation() {
    const datesUpdated = normalizeOrganizerTaskDates();
    const createdCount = materializeDueRecurrences();
    if (createdCount > 0 || datesUpdated) {
        saveState();
        refreshTaskContainersState();
        if (createdCount > 0) {
            showToast(createdCount === 1 ? 'Tarefa recorrente adicionada.' : `${createdCount} tarefas recorrentes adicionadas.`);
        }
    }
    scheduleRecurrenceWakeUp();
    scheduleDateRefresh();
}

function scheduleDateRefresh() {
    window.clearTimeout(dateRefreshTimer);
    const nextMidnight = new Date();
    nextMidnight.setHours(24, 0, 1, 0);
    dateRefreshTimer = window.setTimeout(runRecurrenceActivation, Math.max(100, nextMidnight.getTime() - Date.now()));
}

function normalizeTaskImportance(task) {
    if (!task || typeof task !== 'object' || typeof task.important === 'boolean') return false;
    task.important = false;
    return true;
}

function normalizeOrganizerTaskImportance() {
    let changed = false;
    state.inbox.forEach(task => { changed = normalizeTaskImportance(task) || changed; });
    state.blocks.forEach(block => (block.tasks || []).forEach(task => { changed = normalizeTaskImportance(task) || changed; }));
    return changed;
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll(':scope > .task-card:not(.dragging):not(.hidden-by-filter)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

function getDragDropTargetBlock(container, x, y) {
    const blocks = [...container.querySelectorAll('.block-card:not(.dragging-block):not([hidden])')]
        .map(element => ({ element, box: element.getBoundingClientRect() }));
    if (blocks.length === 0) return null;

    // Agrupa os cartões pelas linhas visuais da grade. Dessa forma, os espaços
    // entre os blocos também funcionam como áreas válidas para reposicionamento.
    const rows = [];
    blocks.forEach(item => {
        let row = rows.find(candidate => Math.abs(candidate.top - item.box.top) < 24);
        if (!row) {
            row = { top: item.box.top, items: [] };
            rows.push(row);
        }
        row.items.push(item);
    });
    rows.sort((a, b) => a.top - b.top);
    rows.forEach(row => row.items.sort((a, b) => a.box.left - b.box.left));

    const firstRow = rows[0];
    const lastRow = rows[rows.length - 1];
    const lastRowCenter = lastRow.top + Math.max(...lastRow.items.map(item => item.box.height)) / 2;
    if (y > lastRowCenter) {
        const lastItem = lastRow.items[lastRow.items.length - 1];
        return { before: null, indicator: lastItem.element, after: true };
    }

    let row = firstRow;
    for (let index = 0; index < rows.length - 1; index++) {
        const current = rows[index];
        const next = rows[index + 1];
        const currentCenter = current.top + Math.max(...current.items.map(item => item.box.height)) / 2;
        const nextCenter = next.top + Math.max(...next.items.map(item => item.box.height)) / 2;
        if (y < (currentCenter + nextCenter) / 2) {
            row = current;
            break;
        }
        row = next;
    }

    const draggingBox = document.querySelector('.dragging-block')?.getBoundingClientRect();
    const movingRight = draggingBox && x > draggingBox.left + draggingBox.width / 2;
    const movingLeft = draggingBox && x < draggingBox.left + draggingBox.width / 2;
    const threshold = movingRight
        ? BLOCK_DROP_DIRECTIONAL_THRESHOLD
        : movingLeft
            ? 1 - BLOCK_DROP_DIRECTIONAL_THRESHOLD
            : 0.5;
    const itemBeforePointer = row.items.find(item => x < item.box.left + item.box.width * threshold);
    if (itemBeforePointer) {
        // Ao mover para a direita, a posição escolhida fica logo após o cartão
        // anterior. Destacá-lo torna o destino visual óbvio, em vez de acender
        // a borda superior do próximo cartão da grade.
        const itemIndex = row.items.indexOf(itemBeforePointer);
        if (movingRight && itemIndex > 0) {
            return { before: itemBeforePointer.element, indicator: row.items[itemIndex - 1].element, after: true };
        }
        return { before: itemBeforePointer.element, indicator: itemBeforePointer.element, after: false };
    }

    const rowIndex = rows.indexOf(row);
    const nextRowFirstItem = rows[rowIndex + 1]?.items[0];
    const lastItem = row.items[row.items.length - 1];
    return nextRowFirstItem
        ? { before: nextRowFirstItem.element, indicator: lastItem.element, after: true }
        : { before: null, indicator: lastItem.element, after: true };
}

function previewBlockDrop(blocksPanel, x, y) {
    const dragging = document.querySelector('.dragging-block');
    const swapTarget = [...blocksPanel.querySelectorAll('.block-card:not(.dragging-block):not(.block-locked):not([hidden])')].find(card => {
        const box = card.getBoundingClientRect();
        return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
    });

    if (dragging && swapTarget) {
        document.querySelectorAll('.drop-before, .drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
        document.querySelectorAll('.block-swap-target').forEach(el => el.classList.remove('block-swap-target'));
        swapTarget.classList.add('block-swap-target');
        pendingDrop = { container: blocksPanel, swapWith: swapTarget };
        return;
    }

    const target = getDragDropTargetBlock(blocksPanel, x, y);
    if (dragging && target && target.before !== dragging) {
        previewDrop(blocksPanel, target.before, target.indicator, target.after);
    } else {
        clearAllDragOver();
    }
}

function getAutoScrollSpeed(pointer, start, end) {
    const edge = Math.min(BLOCK_DRAG_SCROLL_EDGE, Math.max(24, (end - start) / 3));
    if (pointer < start + edge) return -Math.ceil(BLOCK_DRAG_SCROLL_MAX_SPEED_UP * (1 - (pointer - start) / edge));
    if (pointer > end - edge) return Math.ceil(BLOCK_DRAG_SCROLL_MAX_SPEED_DOWN * (1 - (end - pointer) / edge));
    return 0;
}

function stopBlockDragAutoScroll() {
    blockDragPointer = null;
    if (blockDragScrollFrame) cancelAnimationFrame(blockDragScrollFrame);
    blockDragScrollFrame = null;
}

function updateBlockDragAutoScroll(x, y) {
    blockDragPointer = { x, y };
    if (!blockDragScrollFrame) blockDragScrollFrame = requestAnimationFrame(runBlockDragAutoScroll);
}

function runBlockDragAutoScroll() {
    blockDragScrollFrame = null;
    if (!dragData?.blockId || !blockDragPointer) return;

    const blocksPanel = document.getElementById('blocks-panel');
    const panelBox = blocksPanel.getBoundingClientRect();
    const { x, y } = blockDragPointer;
    let didScrollPanel = false;

    if (x >= panelBox.left && x <= panelBox.right && y >= panelBox.top && y <= panelBox.bottom) {
        const panelSpeed = getAutoScrollSpeed(y, panelBox.top, panelBox.bottom);
        if (panelSpeed) {
            const previousScrollTop = blocksPanel.scrollTop;
            blocksPanel.scrollBy({ top: panelSpeed });
            didScrollPanel = blocksPanel.scrollTop !== previousScrollTop;
        }
    }

    if (!didScrollPanel) {
        const pageSpeed = getAutoScrollSpeed(y, 0, window.innerHeight);
        if (pageSpeed) window.scrollBy({ top: pageSpeed });
    }

    previewBlockDrop(blocksPanel, x, y);
    blockDragScrollFrame = requestAnimationFrame(runBlockDragAutoScroll);
}

function scrollBlocksWhileDragging(event) {
    if (!dragData?.blockId) return;

    const blocksPanel = document.getElementById('blocks-panel');
    const wheelSpeed = event.deltaY > 0 ? BLOCK_DRAG_WHEEL_SPEED_DOWN : BLOCK_DRAG_WHEEL_SPEED_UP;
    const scrollAmount = event.deltaY * wheelSpeed;
    const previousScrollTop = blocksPanel.scrollTop;
    blocksPanel.scrollBy({ top: scrollAmount });

    // Em telas onde a rolagem pertence à página, usa a mesma roda do mouse.
    if (blocksPanel.scrollTop === previousScrollTop) window.scrollBy({ top: scrollAmount });
    event.preventDefault();

    if (blockDragPointer) previewBlockDrop(blocksPanel, blockDragPointer.x, blockDragPointer.y);
}

function rebuildStateFromDOM() {
    const previousMyDayTaskIds = new Set(
        state.blocks.find(isMyDayBlock)?.tasks.map(task => task.id) || []
    );
    const allTasks = new Map();
    state.inbox.forEach(t => allTasks.set(t.id, t));
    state.blocks.forEach(b => b.tasks.forEach(t => allTasks.set(t.id, t)));

    const inboxTasksEl = document.getElementById('inbox-tasks');
    if (inboxTasksEl) {
        state.inbox = Array.from(inboxTasksEl.querySelectorAll('.task-card'))
            .map(card => allTasks.get(card.dataset.taskId))
            .filter(Boolean);
    }

    const newBlocks = [];
    document.querySelectorAll('.block-card').forEach(blockCard => {
        const blockId = blockCard.dataset.blockId;
        const block = state.blocks.find(b => b.id === blockId);
        if (block && isBlockInSequenceView(blockId)) {
            // A aba "Sequência" mostra só parte das tarefas: a lista real fica como está.
            newBlocks.push(block);
        } else if (block) {
            block.tasks = Array.from(blockCard.querySelectorAll('.task-card'))
                .map(card => allTasks.get(card.dataset.taskId))
                .filter(Boolean);
            newBlocks.push(block);
        }
    });
    if (newBlocks.length === state.blocks.length) {
        state.blocks = newBlocks;
    }

    const myDayPositionRestored = ensureMyDayBlock();
    const myDayBlock = state.blocks.find(isMyDayBlock);
    myDayBlock.tasks
        .filter(task => !previousMyDayTaskIds.has(task.id))
        .forEach(assignTaskToMyDay);

    saveState();
    if (myDayPositionRestored) {
        renderInitialView();
        return;
    }
    refreshTaskContainersState();
    refreshTaskVisibility();
}

// ===========================
// PERSISTENCE
// ===========================
function saveState() {
    // Remove da sequência as séries que deixaram de existir (tarefa excluída ou sem repetição).
    if (pruneRecurrenceSequence()) updateSequenceChips();
    try {
        if (window.FocusCloud?.writeLocalState) {
            window.FocusCloud.writeLocalState(STORAGE_KEY, state);
        } else {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        }
        window.FocusCloud?.scheduleOrganizerSave(state);
    } catch (e) {
        console.error('Failed to save state:', e);
    }
}

// Copia para o estado em memória os campos de uma versão carregada (nuvem ou local).
function applyLoadedState(source) {
    state.inbox = source.inbox || [];
    state.blocks = source.blocks || [];
    state.deletedItems = Array.isArray(source.deletedItems) ? source.deletedItems : [];
    state.activeFilter = source.activeFilter || 'all';
    state.searchQuery = source.searchQuery || '';
    state.collapsedCompletedSections = source.collapsedCompletedSections || [];
    state.hiddenBlockIds = source.hiddenBlockIds || [];
    state.recurrenceSequence = source.recurrenceSequence || [];
    state.folders = source.folders || [];
    state.activeFolderId = source.activeFolderId || null;
    normalizeFilterOrders(source);
    return normalizeOrganizerTaskImportance();
}

async function loadState() {
    let localState = null;
    try {
        if (window.FocusCloud?.readLocalRecord) {
            localState = window.FocusCloud.readLocalRecord(STORAGE_KEY).state;
        } else {
            const data = localStorage.getItem(STORAGE_KEY);
            if (data) localState = JSON.parse(data);
        }
    } catch (e) {
        console.error('Failed to load state:', e);
    }

    if (window.FocusCloud?.configured) {
        try {
            const result = await window.FocusCloud.resolveOrganizerState();
            if (result.state) {
                const normalized = applyLoadedState(result.state);
                if (result.source === 'local') {
                    if (result.reason === 'cloud-empty') {
                        window.FocusCloud.showStatus('A cópia local foi preservada; a nuvem estava vazia', 'warning');
                    }
                    // Alterações feitas aqui sobre a versão atual da nuvem: envia.
                    if (result.pushLocal) window.FocusCloud.scheduleOrganizerSave(state);
                } else {
                    if (result.discardedUnsyncedLocal) {
                        window.FocusCloud.showStatus('Carreguei a versão mais recente da nuvem; o que estava pendente aqui ficou guardado para recuperação', 'warning');
                    }
                    if (normalized) window.FocusCloud.scheduleOrganizerSave(state);
                }
                return true;
            }
        } catch (e) {
            console.error('Failed to load cloud state:', e);
            window.FocusCloud.showStatus('Usando a cópia local', 'warning');
        }
    }

    if (localState) {
        applyLoadedState(localState);
        return true;
    }

    return false;
}

// ===========================
// THEME
// ===========================
function initTheme() {
    const saved = localStorage.getItem('focusOrganizerTheme');
    if (saved) {
        document.documentElement.setAttribute('data-theme', saved);
    }
    updateThemeIcon();
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    let next;
    if (current === 'dark') next = 'light';
    else if (current === 'light') next = 'dark';
    else next = prefersDark ? 'light' : 'dark';

    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('focusOrganizerTheme', next);
    updateThemeIcon();
}

function updateThemeIcon() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark' ||
        (!document.documentElement.getAttribute('data-theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.getElementById('icon-sun').style.display = isDark ? 'none' : 'block';
    document.getElementById('icon-moon').style.display = isDark ? 'block' : 'none';
}

// ===========================
// MODAL
// ===========================
let modalResolve = null;

function showModal(title, text, options = {}) {
    document.getElementById('modal-title').textContent = title;
    const textEl = document.getElementById('modal-text');
    textEl.textContent = text;
    textEl.style.whiteSpace = 'pre-line';
    const confirmButton = document.getElementById('modal-confirm');
    const cancelButton = document.getElementById('modal-cancel');
    confirmButton.textContent = options.confirmLabel || 'Remover';
    cancelButton.textContent = options.cancelLabel || 'Cancelar';
    const danger = options.danger !== false;
    confirmButton.classList.toggle('danger', danger);
    confirmButton.classList.toggle('primary', !danger);
    document.getElementById('modal-overlay').classList.add('open');
    return new Promise(resolve => {
        modalResolve = resolve;
    });
}

function closeModal(result) {
    document.getElementById('modal-overlay').classList.remove('open');
    if (modalResolve) {
        modalResolve(result);
        modalResolve = null;
    }
}

document.getElementById('modal-confirm').addEventListener('click', () => closeModal(true));
document.getElementById('modal-cancel').addEventListener('click', () => closeModal(false));
document.getElementById('modal-overlay').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal(false);
});

// ===========================
// RENDER: TASK CARD
// ===========================
function taskMatchesCurrentView(task) {
    if (state.activeFilter !== 'all') {
        if (state.activeFilter === 'atrasadas') {
            const todayStr = RECURRENCE.today();
            const hasPastDate = task.days.some(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d < todayStr);
            if (!hasPastDate) return false;
        } else if (state.activeFilter === 'futuras') {
            const todayStr = RECURRENCE.today();
            const hasFutureDate = task.days.some(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && d > todayStr);
            if (!hasFutureDate) return false;
        } else if (state.activeFilter === 'important') {
            if (!task.important) return false;
        } else {
            const exactDate = getTaskExactDate(task);
            const category = exactDate ? getCategoryForDate(exactDate) : null;
            if (category !== state.activeFilter) return false;
        }
    }

    if (state.searchQuery) {
        const q = state.searchQuery.toLowerCase();
        const matchTask = task.text.toLowerCase().includes(q);
        const matchSubtask = task.subtasks && task.subtasks.some(subtask => subtask.text.toLowerCase().includes(q));
        if (!matchTask && !matchSubtask) return false;
    }

    return true;
}

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function formatShortDate(dateString) {
    const date = RECURRENCE.parseLocalDate(dateString);
    if (!date) return dateString || '';
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return sameYear ? `${dd}/${mm}` : `${dd}/${mm}/${String(date.getFullYear()).slice(-2)}`;
}

function buildTaskDayChip(task) {
    const exactDate = getTaskExactDate(task);
    if (!exactDate) return null;
    const category = getCategoryForDate(exactDate);
    const date = RECURRENCE.parseLocalDate(exactDate);
    let label;
    let bg = 'var(--bg-secondary)';
    let color = 'var(--text-secondary)';
    if (category === 'atrasadas') {
        label = `Atrasada ${formatShortDate(exactDate)}`;
        bg = 'rgba(231,76,60,0.14)';
        color = 'var(--status-overdue)';
    } else if (category === 'hoje' || category === 'amanha') {
        label = DAY_CONFIG[category].label;
        bg = DAY_CONFIG[category].bg;
        color = DAY_CONFIG[category].color;
    } else if (DAY_CONFIG[category] && date) {
        label = `${WEEKDAY_SHORT[date.getDay()]} ${formatShortDate(exactDate)}`;
        bg = DAY_CONFIG[category].bg;
        color = DAY_CONFIG[category].color;
    } else {
        label = date ? `${WEEKDAY_SHORT[date.getDay()]} ${formatShortDate(exactDate)}` : formatShortDate(exactDate);
    }
    const chip = document.createElement('span');
    chip.className = 'day-chip';
    chip.style.background = bg;
    chip.style.color = color;
    chip.title = `Vence em ${formatDisplayDate(exactDate)} — clique para remover a data`;
    chip.innerHTML = '<svg class="remove-chip" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    chip.prepend(document.createTextNode(label));
    return chip;
}

function renderTaskCard(task, options = {}) {
    const card = document.createElement('div');
    card.className = 'task-card' + (task.completed ? ' completed' : '');
    const isTaskLocked = task.locked === true;
    const dragDisabled = isTaskLocked || options.inSequenceView === true;
    card.draggable = !dragDisabled;
    card.classList.toggle('task-locked', isTaskLocked);
    card.dataset.taskId = task.id;

    if (options.animateEntry && !prefersReducedMotion()) {
        card.classList.add('task-entering');
        card.addEventListener('animationend', () => card.classList.remove('task-entering'), { once: true });
    }

    card.classList.toggle('hidden-by-filter', !options.inSequenceView && !taskMatchesCurrentView(task));

    const taskColor = TASK_COLORS.includes(task.color) ? task.color : null;
    if (taskColor) {
        card.classList.add('has-task-color');
        card.style.setProperty('--task-color', `var(--block-${taskColor})`);
    }

    // Checkbox
    const checkbox = document.createElement('div');
    checkbox.className = 'task-checkbox';
    checkbox.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    checkbox.addEventListener('click', (e) => {
        e.stopPropagation();
        const location = findTaskLocation(task.id);
        setTaskCompleted(task, !task.completed);
        saveState();
        refreshTaskContainerState(location);
    });

    // Content
    const content = document.createElement('div');
    content.className = 'task-content';

    const textEl = document.createElement('div');
    textEl.className = 'task-text';
    textEl.textContent = task.text;
    textEl.title = 'Clique para editar';
    textEl.addEventListener('click', (e) => {
        e.stopPropagation();
        startEditTask(task, textEl, card);
    });
    content.appendChild(textEl);

    // Data: uma única etiqueta compacta ("Hoje", "Amanhã", "Qua 02/12", "Atrasada 28/11"...)
    const dayChip = buildTaskDayChip(task);
    if (dayChip) {
        const chipsEl = document.createElement('div');
        chipsEl.className = 'task-chips';
        dayChip.addEventListener('click', (e) => {
            e.stopPropagation();
            task.days = [];
            if (task.completed && task.recurrence && !task.recurrence.spawnedTaskId) {
                delete task.recurrence.nextDate;
                ensureRecurringTaskSchedule(task);
                scheduleRecurrenceWakeUp();
            }
            saveState();
            refreshTaskCard(task);
        });
        chipsEl.appendChild(dayChip);
        content.appendChild(chipsEl);
    }

    const recurrence = RECURRENCE.normalize(task.recurrence);
    if (recurrence) {
        let chipsEl = content.querySelector('.task-chips');
        if (!chipsEl) {
            chipsEl = document.createElement('div');
            chipsEl.className = 'task-chips';
            content.appendChild(chipsEl);
        }
        const recurrenceChip = document.createElement('button');
        recurrenceChip.type = 'button';
        recurrenceChip.className = 'recurrence-chip';
        recurrenceChip.title = recurrence.spawnedTaskId
            ? 'A repetição continua na próxima ocorrência'
            : recurrence.nextDate
                ? `Próxima ocorrência em ${formatDisplayDate(recurrence.nextDate)}`
                : 'Editar repetição';
        recurrenceChip.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg><span class="chip-label"></span>`;
        recurrenceChip.lastChild.textContent = RECURRENCE.getLabel(recurrence);
        recurrenceChip.title = `Repetir: ${RECURRENCE.getLabel(recurrence)} — ${recurrenceChip.title}`;
        recurrenceChip.addEventListener('click', (event) => {
            event.stopPropagation();
            toggleRepeatPicker(task, recurrenceChip);
        });
        chipsEl.appendChild(recurrenceChip);

        const sequencePosition = getSequencePosition(recurrence.seriesId);
        if (sequencePosition) {
            const sequenceChip = document.createElement('button');
            sequenceChip.type = 'button';
            sequenceChip.className = 'sequence-chip';
            sequenceChip.dataset.seriesId = recurrence.seriesId;
            sequenceChip.textContent = `#${sequencePosition}`;
            sequenceChip.title = `Posição ${sequencePosition} na sequência — clique para alterar`;
            sequenceChip.addEventListener('click', (event) => {
                event.stopPropagation();
                toggleRepeatPicker(task, sequenceChip);
            });
            chipsEl.appendChild(sequenceChip);
        }
    }

    // Lembrete e anotação
    const reminderDate = parseReminder(task.reminder);
    if (reminderDate || task.note) {
        let chipsEl = content.querySelector('.task-chips');
        if (!chipsEl) {
            chipsEl = document.createElement('div');
            chipsEl.className = 'task-chips';
            content.appendChild(chipsEl);
        }
        if (reminderDate) {
            const reminderChip = document.createElement('span');
            reminderChip.className = 'reminder-chip' + (reminderDate < new Date() && !task.completed ? ' overdue' : '');
            reminderChip.title = `Lembrete: ${formatReminder(reminderDate)}`;
            reminderChip.innerHTML = `${BELL_ICON}<span></span>`;
            reminderChip.lastChild.textContent = formatReminder(reminderDate, true);
            chipsEl.appendChild(reminderChip);
        }
        if (task.note) {
            const noteChip = document.createElement('span');
            noteChip.className = 'note-chip';
            noteChip.title = 'Tem anotação';
            noteChip.setAttribute('aria-label', 'Tem anotação');
            noteChip.innerHTML = NOTE_ICON;
            chipsEl.appendChild(noteChip);
        }
    }

    // Subtasks Badge
    const subtasks = task.subtasks || [];
    if (subtasks.length > 0) {
        const completedCount = subtasks.filter(s => s.completed).length;
        let chipsEl = content.querySelector('.task-chips');
        if (!chipsEl) {
            chipsEl = document.createElement('div');
            chipsEl.className = 'task-chips';
            content.appendChild(chipsEl);
        }
        const badgeEl = document.createElement('span');
        badgeEl.className = 'task-subtask-badge';
        badgeEl.title = `${completedCount} de ${subtasks.length} etapas concluídas`;
        badgeEl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg> ${completedCount}/${subtasks.length}`;
        chipsEl.appendChild(badgeEl);
    }

    // Actions
    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const importantBtn = document.createElement('button');
    importantBtn.type = 'button';
    importantBtn.className = 'task-important-btn';
    importantBtn.title = 'Marcar como importante';
    importantBtn.setAttribute('aria-label', 'Marcar como importante');
    importantBtn.setAttribute('aria-pressed', String(task.important));
    importantBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.1 8.3 22 9.3 17 14.2 18.2 21.1 12 17.8 5.8 21.1 7 14.2 2 9.3 8.9 8.3 12 2"></polygon></svg>';
    importantBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        task.important = !task.important;
        importantBtn.setAttribute('aria-pressed', String(task.important));
        importantBtn.title = task.important ? 'Remover importÃ¢ncia' : 'Marcar como importante';
        importantBtn.setAttribute('aria-label', importantBtn.title);
        saveState();
        refreshTaskVisibility();
    });

    const colorBtn = document.createElement('button');
    colorBtn.type = 'button';
    colorBtn.className = 'task-color-btn';
    colorBtn.title = taskColor ? 'Mudar cor da tarefa' : 'Escolher cor da tarefa';
    colorBtn.setAttribute('aria-label', colorBtn.title);
    colorBtn.setAttribute('aria-haspopup', 'true');
    // Desenhado como os outros ícones (SVG 24×24, traço 2) para ter o mesmo tamanho e espessura.
    colorBtn.innerHTML = '<svg class="task-color-dot" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle></svg>';
    colorBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTaskColorPicker(task, colorBtn);
    });

    const lockBtn = document.createElement('button');
    lockBtn.type = 'button';
    lockBtn.className = 'task-lock-btn';
    lockBtn.title = isTaskLocked ? 'Tarefa travada — clique para destravar' : 'Travar posição da tarefa';
    lockBtn.setAttribute('aria-label', isTaskLocked ? 'Destravar a tarefa' : 'Travar a posição da tarefa');
    lockBtn.setAttribute('aria-pressed', String(isTaskLocked));
    lockBtn.innerHTML = isTaskLocked ? LOCK_ICON_CLOSED : LOCK_ICON_OPEN;
    lockBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (task.locked === true) delete task.locked;
        else task.locked = true;
        saveState();
        refreshTaskCard(task);
    });

    // Details button
    const detailsBtn = document.createElement('button');
    detailsBtn.className = 'task-action-btn';
    detailsBtn.title = 'Subtarefas / Detalhes';
    detailsBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>';
    detailsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openSidePanel(task);
    });

    // Day picker button
    const dayBtn = document.createElement('button');
    dayBtn.className = 'task-action-btn';
    dayBtn.title = 'Adicionar dia';
    dayBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
    dayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleDayPicker(task, card);
    });

    // Repeat picker button
    const repeatBtn = document.createElement('button');
    repeatBtn.type = 'button';
    repeatBtn.className = 'task-action-btn repeat-action-btn';
    repeatBtn.classList.toggle('active', Boolean(recurrence));
    repeatBtn.title = recurrence ? `Repetir: ${RECURRENCE.getLabel(recurrence)}` : 'Repetir tarefa';
    repeatBtn.setAttribute('aria-label', repeatBtn.title);
    repeatBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path></svg>';
    repeatBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        toggleRepeatPicker(task, repeatBtn);
    });

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.className = 'task-action-btn danger';
    delBtn.title = 'Excluir';
    delBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';
    delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(task.id);
    });

    actions.appendChild(detailsBtn);
    actions.appendChild(dayBtn);
    actions.appendChild(repeatBtn);
    actions.appendChild(delBtn);

    card.appendChild(checkbox);
    card.appendChild(content);
    card.appendChild(actions);
    card.appendChild(lockBtn);
    card.appendChild(colorBtn);
    card.appendChild(importantBtn);

    // Clique direito: menu de opções no modelo do Microsoft To Do
    card.addEventListener('contextmenu', (e) => {
        if (e.target.closest('input, textarea, .day-picker')) return;
        e.preventDefault();
        e.stopPropagation();
        const point = getContextMenuPoint(e, card);
        openTaskContextMenu(task, point.x, point.y);
    });

    // Drag events
    card.addEventListener('dragstart', (e) => {
        e.stopPropagation(); // Previne que arraste o bloco inteiro quando estiver arrastando apenas a tarefa
        if (dragDisabled || e.target.closest('input, textarea, button') || card.querySelector('.task-text-input')) {
            e.preventDefault();
            return;
        }
        card.classList.add('dragging');
        const source = findTaskLocation(task.id);
        dragData = {
            taskId: task.id,
            sourceType: source.type,
            sourceBlockId: source.blockId,
        };
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', task.id);
    });

    card.addEventListener('dragend', (e) => {
        e.stopPropagation();
        const converted = dragData?.converted;
        card.classList.remove('dragging');
        dragData = null;
        clearAllDragOver();
        clearTaskConversionTargets();
        if (!converted) rebuildStateFromDOM();
    });

    card.addEventListener('dragover', (e) => {
        if (!dragData?.taskId) return;
        const sourceTask = getTaskById(dragData.taskId);
        const box = card.getBoundingClientRect();
        const subtaskZoneHeight = box.height * SUBTASK_DROP_ZONE_RATIO;
        const subtaskZoneTop = box.top + (box.height - subtaskZoneHeight) / 2;
        const pointerInCenter = e.clientY > subtaskZoneTop && e.clientY < subtaskZoneTop + subtaskZoneHeight;
        if (!pointerInCenter) return;
        e.preventDefault();
        e.stopPropagation();
        clearAllDragOver();
        clearTaskConversionTargets();
        card.classList.add(canConvertTaskToSubtask(sourceTask, task) ? 'task-convert-target' : 'task-convert-unavailable');
        e.dataTransfer.dropEffect = 'move';
    });

    card.addEventListener('dragleave', (e) => {
        if (!card.contains(e.relatedTarget)) card.classList.remove('task-convert-target');
    });

    card.addEventListener('drop', (e) => {
        if (!dragData?.taskId || (!card.classList.contains('task-convert-target') && !card.classList.contains('task-convert-unavailable'))) return;
        e.preventDefault();
        e.stopPropagation();
        const converted = card.classList.contains('task-convert-target') && convertTaskToSubtask(dragData.taskId, task);
        if (converted) dragData.converted = true;
        clearTaskConversionTargets();
    });

    return card;
}

function getTaskLocationKey(location) {
    return location?.type === 'block' ? `block:${location.blockId}` : 'inbox';
}

function renderBlockViewTabs(container, location, sequencedCount) {
    const inSequenceView = isBlockInSequenceView(location.blockId);
    if (sequencedCount === 0 && !inSequenceView) return;

    const tabs = document.createElement('div');
    tabs.className = 'block-view-tabs';
    tabs.setAttribute('role', 'tablist');
    const addTab = (label, active, onSelect) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'block-view-tab';
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', String(active));
        tab.textContent = label;
        tab.addEventListener('click', () => {
            if (active) return;
            onSelect();
            refreshTaskContainerState(location);
        });
        tabs.appendChild(tab);
    };
    addTab('Todas', !inSequenceView, () => sequenceViewBlockIds.delete(location.blockId));
    addTab(`Sequência (${sequencedCount})`, inSequenceView, () => sequenceViewBlockIds.add(location.blockId));
    container.appendChild(tabs);
}

// Aba "Sequência": só as repetitivas sequenciadas (ocorrência atual), na ordem, pendentes e concluídas.
// Sem arrastar, para não reordenar a lista completa a partir de uma lista parcial.
function renderSequenceView(container, tasks, location) {
    const sequenced = getSequencedHeads(tasks);
    container.replaceChildren();
    container.classList.add('sequence-view');
    renderBlockViewTabs(container, location, sequenced.length);
    if (sequenced.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'block-empty';
        empty.textContent = 'Nenhuma tarefa em sequência neste bloco.';
        container.appendChild(empty);
        return;
    }
    sequenced.forEach(task => container.appendChild(renderTaskCard(task, { inSequenceView: true })));
}

function renderTaskCollection(container, tasks, location, options = {}) {
    if (location.type === 'block' && isBlockInSequenceView(location.blockId)) {
        renderSequenceView(container, tasks, location);
        return;
    }
    container.classList.remove('sequence-view');
    const existingIds = new Set(
        [...container.querySelectorAll('.task-card')].map(card => card.dataset.taskId)
    );
    const pendingTasks = tasks.filter(task => !task.completed);
    const completedTasks = tasks.filter(task => task.completed);

    container.replaceChildren();
    if (location.type === 'block') renderBlockViewTabs(container, location, getSequencedHeads(tasks).length);

    pendingTasks.forEach(task => {
        container.appendChild(renderTaskCard(task, {
            animateEntry: options.animateNew && !existingIds.has(task.id)
        }));
    });

    if (tasks.length === 0) appendEmptyTaskState(container, location);

    if (completedTasks.length > 0) {
        const locationKey = getTaskLocationKey(location);
        const isCollapsed = collapsedCompletedSections.has(locationKey);
        const section = document.createElement('div');
        section.className = 'completed-tasks-section';
        section.dataset.locationKey = locationKey;

        const header = document.createElement('div');
        header.className = 'completed-tasks-header';

        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'completed-tasks-toggle';
        toggle.setAttribute('aria-expanded', String(!isCollapsed));
        toggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg><span>Conclu\u00edda</span><span class="completed-tasks-count"></span>';

        const deleteCompletedButton = document.createElement('button');
        deleteCompletedButton.type = 'button';
        deleteCompletedButton.className = 'completed-tasks-delete';
        deleteCompletedButton.title = 'Excluir todas as tarefas concluídas desta lista';
        deleteCompletedButton.setAttribute('aria-label', deleteCompletedButton.title);
        deleteCompletedButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 15H6L5 6m3 0V4h8v2"></path></svg><span>Excluir concluídas</span>';
        deleteCompletedButton.addEventListener('click', () => deleteCompletedTasks(location));

        const list = document.createElement('div');
        list.className = 'completed-tasks-list';
        list.hidden = isCollapsed;

        completedTasks.forEach(task => {
            list.appendChild(renderTaskCard(task, {
                animateEntry: options.animateNew && !existingIds.has(task.id)
            }));
        });

        toggle.addEventListener('click', () => {
            const collapsed = toggle.getAttribute('aria-expanded') === 'true';
            toggle.setAttribute('aria-expanded', String(!collapsed));
            list.hidden = collapsed;
            if (collapsed) collapsedCompletedSections.add(locationKey);
            else collapsedCompletedSections.delete(locationKey);
            saveCollapsedCompletedSections();
        });

        header.append(toggle, deleteCompletedButton);
        section.append(header, list);
        container.appendChild(section);
    }
}

function startEditTask(task, textEl, card) {
    const input = document.createElement('textarea');
    input.className = 'task-text-input';
    input.setAttribute('aria-label', 'Editar tarefa');
    input.value = task.text;
    input.rows = 1;
    
    const adjustHeight = () => autoResizeTextArea(input);
    input.addEventListener('input', adjustHeight);

    textEl.replaceWith(input);
    input.focus();
    input.setSelectionRange(0, input.value.length);
    adjustHeight();

    const finish = () => {
        const val = normalizeTaskText(input.value);
        if (val && val !== task.text) {
            task.text = val;
            saveState();
        }
        refreshTaskCard(task);
    };

    input.addEventListener('blur', finish);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); input.blur(); }
        if (e.key === 'Escape') { input.value = task.text; input.blur(); }
    });
}

function getDateForKey(key) {
    let d = new Date();
    if (key === 'hoje') {
        // today
    } else if (key === 'amanha') {
        d.setDate(d.getDate() + 1);
    } else {
        const daysMap = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 };
        const targetDay = daysMap[key];
        if (targetDay !== undefined) {
            const currentDay = d.getDay();
            let diff = targetDay - currentDay;
            if (diff <= 0) {
                diff += 7;
            }
            d.setDate(d.getDate() + diff);
        } else {
            return null;
        }
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dateStr = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${dateStr}`;
}

function getCategoryForDate(dateString) {
    return RECURRENCE.getTaskCategoryForDate(dateString);
}

function formatDisplayDate(dateString) {
    const date = RECURRENCE.parseLocalDate(dateString);
    if (!date) return dateString || '';
    return new Intl.DateTimeFormat('pt-BR').format(date);
}

function closeTaskPickers() {
    document.querySelectorAll('.day-picker.open, .repeat-picker.open, .task-color-picker.open').forEach(picker => {
        if (typeof picker.closePicker === 'function') picker.closePicker();
        else picker.remove();
    });
}

function setTaskColor(task, color) {
    if (TASK_COLORS.includes(color)) task.color = color;
    else delete task.color;
    saveState();
    refreshTaskCard(task);
}

function toggleTaskColorPicker(task, anchor) {
    const openPicker = document.querySelector('.task-color-picker.open');
    const wasOpenForThisTask = openPicker?.dataset.taskId === task.id;
    closeTaskPickers();
    if (wasOpenForThisTask) return;

    const picker = document.createElement('div');
    picker.className = 'task-color-picker open';
    picker.dataset.taskId = task.id;
    picker.setAttribute('role', 'dialog');
    picker.setAttribute('aria-label', 'Escolher cor da tarefa');

    const addSwatch = (color) => {
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = 'task-color-swatch' + (color ? '' : ' none');
        const isActive = color ? task.color === color : !TASK_COLORS.includes(task.color);
        swatch.setAttribute('aria-pressed', String(isActive));
        swatch.title = color ? 'Usar esta cor' : 'Sem cor';
        swatch.setAttribute('aria-label', swatch.title);
        if (color) swatch.style.setProperty('--swatch-color', `var(--block-${color})`);
        swatch.addEventListener('click', () => {
            close();
            setTaskColor(task, color);
        });
        picker.appendChild(swatch);
    };
    TASK_COLORS.forEach(addSwatch);
    addSwatch(null);

    document.body.appendChild(picker);

    const anchorRect = anchor.getBoundingClientRect();
    const pickerRect = picker.getBoundingClientRect();
    const viewportPadding = 8;
    let top = anchorRect.bottom + 4;
    if (top + pickerRect.height > window.innerHeight - viewportPadding) {
        top = Math.max(viewportPadding, anchorRect.top - pickerRect.height - 4);
    }
    const left = Math.min(
        window.innerWidth - pickerRect.width - viewportPadding,
        Math.max(viewportPadding, anchorRect.right - pickerRect.width)
    );
    picker.style.top = `${top}px`;
    picker.style.left = `${left}px`;

    const close = () => {
        picker.remove();
        document.removeEventListener('click', closeHandler, true);
        document.removeEventListener('keydown', escapeHandler, true);
        window.removeEventListener('resize', close);
        window.removeEventListener('scroll', close, true);
    };
    picker.closePicker = close;
    // Cliques na própria bolinha ficam com o handler dela (abre/fecha).
    const closeHandler = event => {
        if (!picker.contains(event.target) && !anchor.contains(event.target)) close();
    };
    const escapeHandler = event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
            anchor.focus();
        }
    };
    picker.addEventListener('click', event => event.stopPropagation());
    window.setTimeout(() => {
        document.addEventListener('click', closeHandler, true);
        document.addEventListener('keydown', escapeHandler, true);
        window.addEventListener('resize', close);
        window.addEventListener('scroll', close, true);
    }, 10);
    picker.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

// sequencePosition: undefined = não mexe na sequência; null = sai dela; número = posição (1..N).
function setTaskRecurrence(task, value, sequencePosition) {
    const config = RECURRENCE.configOnly(value);
    if (!config) {
        setSeriesSequencePosition(getTaskSeriesId(task), null);
        task.recurrence = null;
    } else {
        const existing = RECURRENCE.normalize(task.recurrence);
        task.recurrence = {
            ...config,
            seriesId: existing?.seriesId || getRecurrenceSeriesId(task),
        };
        ensureRecurringTaskSchedule(task);
        if (sequencePosition !== undefined) setSeriesSequencePosition(task.recurrence.seriesId, sequencePosition);
    }
    saveState();
    scheduleRecurrenceWakeUp();
    // Recarrega a lista da tarefa (abas/contagem) e as abas "Sequência" abertas (a ordem pode ter mudado).
    const location = findTaskLocation(task.id);
    if (location.type !== 'unknown') refreshTaskContainerState(location);
    else refreshTaskCard(task);
    sequenceViewBlockIds.forEach(blockId => {
        if (blockId !== location?.blockId) refreshTaskContainerState({ type: 'block', blockId });
    });
    updateSequenceChips();
    refreshSidePanelRecurrence();
}

function toggleRepeatPicker(task, anchor, options = {}) {
    closeTaskPickers();
    const existing = RECURRENCE.normalize(task.recurrence);
    if (task.completed && existing?.spawnedTaskId) {
        showToast('A repetição continua na ocorrência seguinte.');
        return;
    }

    let draft = RECURRENCE.configOnly(existing);
    const picker = document.createElement('div');
    picker.className = `repeat-picker open${options.sidePanel ? ' side-panel-repeat-picker' : ''}`;
    picker.setAttribute('role', 'dialog');
    picker.setAttribute('aria-label', 'Configurar repetição da tarefa');

    const title = document.createElement('div');
    title.className = 'repeat-picker-title';
    title.textContent = 'Repetir';
    picker.appendChild(title);

    const optionsContainer = document.createElement('div');
    picker.appendChild(optionsContainer);

    const customControls = document.createElement('div');
    customControls.className = 'repeat-custom-controls';
    const intervalInput = document.createElement('input');
    intervalInput.type = 'number';
    intervalInput.min = '1';
    intervalInput.max = '365';
    intervalInput.className = 'repeat-interval-input';
    intervalInput.setAttribute('aria-label', 'Intervalo da repetição');
    const unitSelect = document.createElement('select');
    unitSelect.className = 'repeat-unit-select';
    unitSelect.setAttribute('aria-label', 'Unidade da repetição');
    unitSelect.innerHTML = '<option value="day">dia(s)</option><option value="week">semana(s)</option><option value="month">mês(es)</option><option value="year">ano(s)</option>';
    customControls.append('A cada', intervalInput, unitSelect);
    picker.appendChild(customControls);

    // Sequência: só vale para quem eu escolher incluir.
    pruneRecurrenceSequence();
    const seriesId = getTaskSeriesId(task);
    const currentPosition = getSequencePosition(seriesId);
    let sequenceEnabled = currentPosition > 0;
    const sequenceSlots = state.recurrenceSequence.filter(id => id !== seriesId).length + 1;
    let sequencePosition = currentPosition || suggestSequencePosition(task);

    const sequenceControls = document.createElement('div');
    sequenceControls.className = 'repeat-sequence';
    const sequenceToggleLabel = document.createElement('label');
    sequenceToggleLabel.className = 'repeat-sequence-toggle';
    const sequenceToggle = document.createElement('input');
    sequenceToggle.type = 'checkbox';
    sequenceToggle.checked = sequenceEnabled;
    sequenceToggleLabel.append(sequenceToggle, 'Seguir sequência');
    const sequencePositionLabel = document.createElement('label');
    sequencePositionLabel.className = 'repeat-sequence-position';
    const sequenceSelect = document.createElement('select');
    sequenceSelect.className = 'repeat-unit-select';
    sequenceSelect.setAttribute('aria-label', 'Posição na sequência');
    for (let position = 1; position <= sequenceSlots; position++) {
        const option = document.createElement('option');
        option.value = String(position);
        option.textContent = `${position}º`;
        sequenceSelect.appendChild(option);
    }
    sequenceSelect.value = String(sequencePosition);
    sequencePositionLabel.append('Posição', sequenceSelect, `de ${sequenceSlots}`);
    const sequenceHint = document.createElement('div');
    sequenceHint.className = 'repeat-sequence-hint';
    sequenceHint.textContent = 'Ao reaparecer, as tarefas em sequência ficam no topo, nessa ordem.';
    sequenceControls.append(sequenceToggleLabel, sequencePositionLabel, sequenceHint);
    picker.appendChild(sequenceControls);

    const renderSequence = () => {
        sequenceControls.hidden = !draft;
        sequencePositionLabel.hidden = !sequenceEnabled;
        sequenceHint.hidden = !sequenceEnabled;
    };
    sequenceToggle.addEventListener('change', () => {
        sequenceEnabled = sequenceToggle.checked;
        renderSequence();
        window.requestAnimationFrame(positionPicker);
    });
    sequenceSelect.addEventListener('change', () => {
        sequencePosition = Number.parseInt(sequenceSelect.value, 10) || 1;
    });

    const renderOptions = () => {
        optionsContainer.replaceChildren();
        const recurrenceOptions = [
            ['daily', 'Diariamente'],
            ['weekdays', 'Dias da semana'],
            ['weekly', 'Semanalmente'],
            ['monthly', 'Mensalmente'],
            ['yearly', 'Anualmente'],
            ['custom', 'Personalizar'],
        ];
        recurrenceOptions.forEach(([type, label]) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'repeat-picker-item';
            item.setAttribute('aria-pressed', String(draft?.type === type));
            item.innerHTML = `<span>${label}</span>${draft?.type === type ? '<span aria-hidden="true">✓</span>' : ''}`;
            item.addEventListener('click', event => {
                event.stopPropagation();
                draft = type === 'custom'
                    ? { type, interval: draft?.type === 'custom' ? draft.interval : 1, unit: draft?.type === 'custom' ? draft.unit : 'day' }
                    : { type };
                renderOptions();
            });
            optionsContainer.appendChild(item);
        });
        customControls.hidden = draft?.type !== 'custom';
        if (draft?.type === 'custom') {
            intervalInput.value = String(draft.interval || 1);
            unitSelect.value = draft.unit || 'day';
        }
        renderSequence();
        if (picker.isConnected) window.requestAnimationFrame(positionPicker);
    };

    intervalInput.addEventListener('input', () => {
        if (draft?.type === 'custom') draft.interval = Math.min(365, Math.max(1, Number.parseInt(intervalInput.value, 10) || 1));
    });
    unitSelect.addEventListener('change', () => {
        if (draft?.type === 'custom') draft.unit = unitSelect.value;
    });

    const actions = document.createElement('div');
    actions.className = 'repeat-picker-actions';
    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'repeat-picker-action remove';
    removeButton.textContent = 'Não repetir';
    removeButton.disabled = !existing;
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'repeat-picker-action';
    cancelButton.textContent = 'Cancelar';
    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.className = 'repeat-picker-action confirm';
    confirmButton.textContent = 'Salvar';
    actions.append(removeButton, cancelButton, confirmButton);
    picker.appendChild(actions);

    renderOptions();
    document.body.appendChild(picker);

    const positionPicker = () => {
        const anchorRect = anchor.getBoundingClientRect();
        const pickerRect = picker.getBoundingClientRect();
        const viewportPadding = 8;
        let top = anchorRect.bottom + 4;
        if (top + pickerRect.height > window.innerHeight - viewportPadding) {
            top = Math.max(viewportPadding, anchorRect.top - pickerRect.height - 4);
        }
        const left = Math.min(
            window.innerWidth - pickerRect.width - viewportPadding,
            Math.max(viewportPadding, anchorRect.right - pickerRect.width)
        );
        picker.style.position = 'fixed';
        picker.style.top = `${top}px`;
        picker.style.right = 'auto';
        picker.style.left = `${left}px`;
    };
    positionPicker();

    const close = () => {
        picker.remove();
        document.removeEventListener('click', closeHandler, true);
        document.removeEventListener('keydown', escapeHandler, true);
        window.removeEventListener('resize', close);
        window.removeEventListener('scroll', close, true);
    };
    picker.closePicker = close;
    const closeHandler = event => {
        if (!picker.contains(event.target)) close();
    };
    const escapeHandler = event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
        }
    };
    picker.addEventListener('click', event => event.stopPropagation());
    removeButton.addEventListener('click', () => {
        setTaskRecurrence(task, null);
        close();
    });
    cancelButton.addEventListener('click', close);
    confirmButton.addEventListener('click', () => {
        if (!draft) return close();
        if (draft.type === 'custom') {
            draft.interval = Math.min(365, Math.max(1, Number.parseInt(intervalInput.value, 10) || 1));
            draft.unit = unitSelect.value;
        }
        setTaskRecurrence(task, draft, sequenceEnabled ? sequencePosition : null);
        close();
    });
    window.setTimeout(() => {
        document.addEventListener('click', closeHandler, true);
        document.addEventListener('keydown', escapeHandler, true);
        window.addEventListener('resize', close);
        window.addEventListener('scroll', close, true);
    }, 10);
}

// options.anchor: abre flutuando junto a esse botão (painel/etapas) em vez de dentro do card.
// options.target: objeto cujas datas são editadas (padrão: a própria tarefa).
// options.onSave(days): substitui o salvamento padrão da tarefa.
function toggleDayPicker(task, card, options = {}) {
    closeTaskPickers();

    const target = options.target || task;
    const picker = document.createElement('div');
    picker.className = 'day-picker open';
    let draftDays = [...(target.days || [])];
    let dateInput;

    const setDraftDate = (key, exactDate) => {
        const isCurrentSelection = draftDays.includes(key) && draftDays.includes(exactDate);
        draftDays = isCurrentSelection ? [] : [key, exactDate];
        if (dateInput) dateInput.value = exactDate || '';
        renderOptions();
    };

    const renderOptions = () => {
        picker.querySelectorAll('.day-picker-item').forEach(item => item.remove());
        const reference = dateInput || picker.firstChild;
        Object.entries(DAY_CONFIG).forEach(([key, cfg]) => {
            const item = document.createElement('button');
            const isActive = draftDays.includes(key);
            item.type = 'button';
            item.className = 'day-picker-item';
            item.setAttribute('aria-pressed', String(isActive));
            item.innerHTML = `<span class="picker-dot" style="background:${isActive ? cfg.color : 'var(--border)'}"></span>${cfg.label}${isActive ? ' ✓' : ''}`;
            item.addEventListener('click', (e) => {
                e.stopPropagation();
                setDraftDate(key, getDateForKey(key));
            });
            picker.insertBefore(item, reference);
        });
    };

    const customDateKey = draftDays.find(d => /^\d{4}-\d{2}-\d{2}$/.test(d));
    dateInput = document.createElement('input');
    dateInput.type = 'date';
    dateInput.className = 'day-picker-date-input';
    dateInput.value = customDateKey || '';
    dateInput.addEventListener('change', (e) => {
        e.stopPropagation();
        const category = getCategoryForDate(dateInput.value);
        draftDays = category && dateInput.value ? [category, dateInput.value] : [];
        renderOptions();
    });
    dateInput.addEventListener('click', (e) => e.stopPropagation());
    picker.appendChild(dateInput);

    const actions = document.createElement('div');
    actions.className = 'day-picker-actions';
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'day-picker-action';
    cancelButton.textContent = 'Cancelar';
    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.className = 'day-picker-action confirm';
    confirmButton.textContent = 'OK';
    actions.append(cancelButton, confirmButton);
    picker.appendChild(actions);
    renderOptions();

    if (options.anchor) {
        picker.classList.add('floating-picker');
        document.body.appendChild(picker);
        const anchorRect = options.anchor.getBoundingClientRect();
        const pickerRect = picker.getBoundingClientRect();
        let top = anchorRect.bottom + 4;
        if (top + pickerRect.height > window.innerHeight - 8) top = Math.max(8, anchorRect.top - pickerRect.height - 4);
        const left = Math.min(window.innerWidth - pickerRect.width - 8, Math.max(8, anchorRect.right - pickerRect.width));
        picker.style.top = `${top}px`;
        picker.style.left = `${left}px`;
    } else {
        card.style.position = 'relative';
        card.appendChild(picker);
    }

    const close = () => {
        picker.remove();
        document.removeEventListener('click', closeHandler, true);
        document.removeEventListener('keydown', escapeHandler, true);
    };
    picker.closePicker = close;
    const closeHandler = (e) => {
        if (!picker.contains(e.target)) close();
    };
    const escapeHandler = (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            close();
        }
    };

    cancelButton.addEventListener('click', close);
    confirmButton.addEventListener('click', () => {
        if (options.onSave) {
            close();
            options.onSave(draftDays);
            return;
        }
        task.days = draftDays;
        if (task.completed && task.recurrence && !task.recurrence.spawnedTaskId) {
            delete task.recurrence.nextDate;
            ensureRecurringTaskSchedule(task);
            scheduleRecurrenceWakeUp();
        }
        saveState();
        close();
        refreshTaskCard(task);
    });
    picker.addEventListener('click', e => e.stopPropagation());
    setTimeout(() => {
        document.addEventListener('click', closeHandler, true);
        document.addEventListener('keydown', escapeHandler, true);
    }, 10);
}

function findTaskLocation(taskId) {
    if (state.inbox.find(t => t.id === taskId)) {
        return { type: 'inbox', blockId: null };
    }
    for (const block of state.blocks) {
        if (block.tasks.find(t => t.id === taskId)) {
            return { type: 'block', blockId: block.id };
        }
    }
    return { type: 'unknown', blockId: null };
}

function removeTaskFromSource(taskId) {
    state.inbox = state.inbox.filter(t => t.id !== taskId);
    for (const block of state.blocks) {
        block.tasks = block.tasks.filter(t => t.id !== taskId);
    }
}

function getTaskById(taskId) {
    const inboxTask = state.inbox.find(t => t.id === taskId);
    if (inboxTask) return inboxTask;
    for (const block of state.blocks) {
        const t = block.tasks.find(t => t.id === taskId);
        if (t) return t;
    }
    return null;
}

function cloneData(value) {
    return JSON.parse(JSON.stringify(value));
}

function getTaskCollection(location) {
    if (!location || location.type === 'unknown') return null;
    if (location.type === 'inbox') return state.inbox;
    return state.blocks.find(block => block.id === location.blockId)?.tasks || null;
}

function addDeletedItem(kind, value, source) {
    if (!Array.isArray(state.deletedItems)) state.deletedItems = [];
    state.deletedItems.unshift({
        id: genId(),
        kind,
        item: cloneData(value),
        source: cloneData(source),
        deletedAt: new Date().toISOString(),
    });
}

function getDeletedSourceLabel(entry) {
    if (entry.kind === 'subtask') {
        return entry.source?.parentTitle ? `Subtarefa de “${entry.source.parentTitle}”` : 'Subtarefa';
    }
    if (entry.source?.type === 'block') return entry.source.blockTitle || 'Bloco';
    return 'Inbox';
}

function updateTrashCount() {
    const count = document.getElementById('trash-count');
    if (!count) return;
    const total = Array.isArray(state.deletedItems) ? state.deletedItems.length : 0;
    count.textContent = total;
    count.hidden = total === 0;
}

function renderDeletedItems() {
    const list = document.getElementById('trash-list');
    if (!list) return;
    list.replaceChildren();
    const deletedItems = Array.isArray(state.deletedItems) ? state.deletedItems : [];
    const emptyTrashButton = document.getElementById('trash-empty');
    if (emptyTrashButton) emptyTrashButton.hidden = deletedItems.length === 0;
    if (deletedItems.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'trash-empty';
        empty.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 15H6L5 6"></path><path d="M10 11v6M14 11v6"></path></svg><strong>A lixeira está vazia</strong><span>Itens excluídos aparecerão aqui.</span>';
        list.appendChild(empty);
        updateTrashCount();
        return;
    }

    deletedItems.forEach(entry => {
        const row = document.createElement('div');
        row.className = 'trash-item';
        const icon = document.createElement('div');
        icon.className = 'trash-item-icon';
        icon.innerHTML = entry.kind === 'subtask'
            ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11h10M9 16h7"></path><path d="M5 5h.01M5 11h.01M5 16h.01"></path></svg>'
            : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"></rect><path d="m8 12 2.5 2.5L16 9"></path></svg>';
        const content = document.createElement('div');
        content.className = 'trash-item-content';
        const title = document.createElement('div');
        title.className = 'trash-item-title';
        title.textContent = entry.item?.text || 'Item sem título';
        const meta = document.createElement('div');
        meta.className = 'trash-item-meta';
        meta.textContent = `${entry.kind === 'subtask' ? 'Subtarefa' : 'Tarefa'} · ${getDeletedSourceLabel(entry)}`;
        content.append(title, meta);
        const restoreButton = document.createElement('button');
        restoreButton.type = 'button';
        restoreButton.className = 'trash-restore-btn';
        restoreButton.title = 'Desfazer exclusão';
        restoreButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"></path><polyline points="3 4 3 10 9 10"></polyline></svg><span>Desfazer</span>';
        restoreButton.addEventListener('click', () => restoreDeletedItem(entry.id));
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'trash-delete-btn';
        deleteButton.title = 'Excluir permanentemente';
        deleteButton.setAttribute('aria-label', `Excluir permanentemente ${entry.item?.text || 'item'}`);
        deleteButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 15H6L5 6m3 0V4h8v2"></path></svg>';
        deleteButton.addEventListener('click', () => permanentlyDeleteItem(entry.id));
        const actions = document.createElement('div');
        actions.className = 'trash-item-actions';
        actions.append(restoreButton, deleteButton);
        row.append(icon, content, actions);
        list.appendChild(row);
    });
    updateTrashCount();
}

function restoreDeletedItem(deletedId) {
    const entry = state.deletedItems?.find(item => item.id === deletedId);
    if (!entry) return;

    if (entry.kind === 'task') {
        if (getTaskById(entry.item.id)) {
            showToast('Essa tarefa já existe na lista.');
            return;
        }
        let collection = getTaskCollection(entry.source);
        let fallback = false;
        if (!collection) {
            collection = state.inbox;
            fallback = true;
        }
        const index = Math.max(0, Math.min(Number.isInteger(entry.source?.index) ? entry.source.index : collection.length, collection.length));
        collection.splice(index, 0, cloneData(entry.item));
        state.deletedItems = state.deletedItems.filter(item => item.id !== deletedId);
        saveState();
        renderInitialView();
        renderDeletedItems();
        showToast(fallback ? 'Tarefa restaurada no Inbox; o bloco original não existe mais.' : 'Tarefa restaurada no local original.');
        return;
    }

    const parentTask = getTaskById(entry.source?.parentTaskId);
    if (!parentTask) {
        showToast('Restaure primeiro a tarefa principal.');
        return;
    }
    if (!Array.isArray(parentTask.subtasks)) parentTask.subtasks = [];
    if (parentTask.subtasks.some(subtask => subtask.id === entry.item.id)) {
        showToast('Essa subtarefa já existe na tarefa principal.');
        return;
    }
    const index = Math.max(0, Math.min(Number.isInteger(entry.source?.index) ? entry.source.index : parentTask.subtasks.length, parentTask.subtasks.length));
    parentTask.subtasks.splice(index, 0, cloneData(entry.item));
    state.deletedItems = state.deletedItems.filter(item => item.id !== deletedId);
    saveState();
    renderSubtasks();
    refreshTaskCard(parentTask);
    renderDeletedItems();
    showToast('Subtarefa restaurada na tarefa original.');
}

async function permanentlyDeleteItem(deletedId) {
    const entry = state.deletedItems?.find(item => item.id === deletedId);
    if (!entry) return;
    closeTrash();
    const confirmed = await showModal(
        'Excluir permanentemente',
        `“${entry.item?.text || 'Item sem título'}” será excluído sem possibilidade de restauração. Deseja continuar?`
    );
    if (confirmed) {
        state.deletedItems = state.deletedItems.filter(item => item.id !== deletedId);
        saveState();
    }
    openTrash();
    if (confirmed) showToast('Item excluído permanentemente.');
}

async function emptyTrash() {
    const total = Array.isArray(state.deletedItems) ? state.deletedItems.length : 0;
    if (total === 0) return;
    closeTrash();
    const confirmed = await showModal(
        'Esvaziar lixeira',
        `${total} item(ns) serão excluídos permanentemente e não poderão ser restaurados. Deseja continuar?`
    );
    if (confirmed) {
        state.deletedItems = [];
        saveState();
    }
    openTrash();
    if (confirmed) showToast('Lixeira esvaziada permanentemente.');
}

function openTrash() {
    renderDeletedItems();
    document.getElementById('trash-modal-overlay')?.classList.add('open');
}

function closeTrash() {
    document.getElementById('trash-modal-overlay')?.classList.remove('open');
}

document.getElementById('btn-trash')?.addEventListener('click', openTrash);
document.getElementById('trash-modal-close')?.addEventListener('click', closeTrash);
document.getElementById('trash-empty')?.addEventListener('click', emptyTrash);
document.getElementById('trash-modal-overlay')?.addEventListener('click', event => {
    if (event.target === event.currentTarget) closeTrash();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeTrash();
});

function animateRemoval(element, className, onComplete) {
    if (!element || prefersReducedMotion()) {
        if (element) element.remove();
        onComplete();
        return;
    }

    if (className === 'task-removing') {
        element.style.height = `${element.offsetHeight}px`;
    }
    element.getBoundingClientRect();
    requestAnimationFrame(() => element.classList.add(className));
    window.setTimeout(() => {
        element.remove();
        onComplete();
    }, 190);
}

async function deleteTask(taskId) {
    const task = getTaskById(taskId);
    if (task && isActiveRecurrenceHead(task)) {
        const confirmed = await showModal(
            'Excluir tarefa repetitiva',
            'Esta é a ocorrência atual de uma tarefa repetitiva. Ao excluí-la, a repetição é encerrada e ela não volta mais. Deseja excluir mesmo assim?'
        );
        if (!confirmed) return;
    }
    const location = findTaskLocation(taskId);
    const collection = getTaskCollection(location);
    const taskIndex = collection ? collection.findIndex(item => item.id === taskId) : -1;
    if (!task || !collection || taskIndex < 0) return;
    addDeletedItem('task', task, {
        type: location.type,
        blockId: location.blockId,
        blockTitle: location.type === 'block' ? state.blocks.find(block => block.id === location.blockId)?.title : null,
        index: taskIndex,
    });
    removeTaskFromSource(taskId);
    saveState();
    renderDeletedItems();
    const card = document.querySelector(`.task-card[data-task-id="${taskId}"]`);
    animateRemoval(card, 'task-removing', () => refreshTaskContainerState(location));
}

async function deleteCompletedTasks(location) {
    const collection = getTaskCollection(location);
    if (!collection) return;
    const allCompleted = collection
        .map((task, index) => ({ task, index }))
        .filter(entry => entry.task.completed);
    // Repetitivas aguardando a próxima data ficam: apagá-las encerraria a repetição.
    const keptRecurring = allCompleted.filter(entry => isActiveRecurrenceHead(entry.task)).length;
    const completedEntries = allCompleted.filter(entry => !isActiveRecurrenceHead(entry.task));
    if (completedEntries.length === 0) {
        if (keptRecurring > 0) {
            showToast(keptRecurring === 1
                ? 'Nada para excluir: a concluída restante é uma repetitiva aguardando a próxima data.'
                : `Nada para excluir: as ${keptRecurring} concluídas restantes são repetitivas aguardando a próxima data.`);
        }
        return;
    }

    const keptText = keptRecurring > 0
        ? ` ${keptRecurring} repetitiva(s) aguardando a próxima data serão mantidas.`
        : '';
    const confirmed = await showModal(
        'Excluir tarefas concluídas',
        `${completedEntries.length} tarefa(s) concluída(s) serão movidas para a lixeira.${keptText} Deseja continuar?`
    );
    if (!confirmed) return;

    const blockTitle = location.type === 'block'
        ? state.blocks.find(block => block.id === location.blockId)?.title
        : null;
    completedEntries.forEach(({ task, index }) => {
        addDeletedItem('task', task, {
            type: location.type,
            blockId: location.blockId,
            blockTitle,
            index,
        });
    });
    [...completedEntries].reverse().forEach(({ index }) => collection.splice(index, 1));

    collapsedCompletedSections.delete(getTaskLocationKey(location));
    state.collapsedCompletedSections = [...collapsedCompletedSections];
    saveState();
    scheduleRecurrenceWakeUp();
    renderDeletedItems();
    refreshTaskContainerState(location);
    showToast(completedEntries.length === 1
        ? 'Tarefa concluída movida para a lixeira.'
        : `${completedEntries.length} tarefas concluídas movidas para a lixeira.`);
}

function createTaskForBlock(block, text) {
    const task = createTask(text);
    if (isMyDayBlock(block)) {
        assignTaskToMyDay(task);
        return task;
    }
    const extractedDay = extractDayFromText(task.text);
    if (extractedDay) setTaskDate(task, getDateForKey(extractedDay));
    return task;
}

// ===========================
// RENDER: BLOCK
// ===========================
function getBlockCSSVars(colorVar) {
    return {
        dot: `var(--block-${colorVar})`,
        bg: `var(--block-${colorVar}-bg)`,
        border: `var(--block-${colorVar}-border)`,
    };
}

function closeHiddenBlocksMenu() {
    const toggle = document.getElementById('hidden-blocks-toggle');
    const menu = document.getElementById('hidden-blocks-menu');
    if (!toggle || !menu) return;
    toggle.setAttribute('aria-expanded', 'false');
    menu.hidden = true;
}

function positionHiddenBlocksMenu() {
    const toggle = document.getElementById('hidden-blocks-toggle');
    const menu = document.getElementById('hidden-blocks-menu');
    if (!toggle || !menu || menu.hidden) return;
    const toggleBox = toggle.getBoundingClientRect();
    const availableWidth = Math.max(0, window.innerWidth - 16);
    const menuWidth = Math.min(300, availableWidth);
    const left = Math.max(8, Math.min(toggleBox.right - menuWidth, window.innerWidth - menuWidth - 8));
    menu.style.left = `${left}px`;
    menu.style.top = `${toggleBox.bottom + 8}px`;
}

function renderHiddenBlocksControl() {
    const control = document.getElementById('hidden-blocks-control');
    const label = document.getElementById('hidden-blocks-label');
    const menu = document.getElementById('hidden-blocks-menu');
    if (!control || !label || !menu) return;

    const hiddenBlocks = state.blocks.filter(block => isBlockHidden(block) && isBlockInActiveFolder(block));
    control.hidden = hiddenBlocks.length === 0;
    label.textContent = `Blocos ocultos (${hiddenBlocks.length})`;
    // Ponto discreto no botão de filtros lembra que há blocos ocultos lá dentro.
    const filterToggle = document.getElementById('filter-toggle');
    if (filterToggle) {
        filterToggle.classList.toggle('has-hidden-blocks', hiddenBlocks.length > 0);
        filterToggle.dataset.hiddenBlocks = hiddenBlocks.length > 0 ? `${hiddenBlocks.length} bloco(s) oculto(s)` : '';
        updateFilterToggle();
    }
    menu.replaceChildren();

    if (hiddenBlocks.length === 0) {
        closeHiddenBlocksMenu();
        return;
    }

    const title = document.createElement('div');
    title.className = 'hidden-blocks-menu-title';
    title.textContent = 'Voltar para a tela principal';
    menu.appendChild(title);

    hiddenBlocks.forEach(block => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'hidden-block-restore';
        button.title = `Mostrar o bloco ${block.title}`;

        const dot = document.createElement('span');
        dot.className = 'hidden-block-restore-dot';
        dot.style.background = isMyDayBlock(block) ? 'var(--my-day)' : getBlockCSSVars(block.colorVar).dot;
        const text = document.createElement('span');
        text.textContent = block.title;
        button.append(dot, text);
        button.addEventListener('click', () => restoreBlock(block.id));
        menu.appendChild(button);
    });

    if (hiddenBlocks.length > 1) {
        const restoreAllButton = document.createElement('button');
        restoreAllButton.type = 'button';
        restoreAllButton.className = 'hidden-block-restore hidden-block-restore-all';
        restoreAllButton.textContent = 'Mostrar todos os blocos';
        restoreAllButton.addEventListener('click', restoreAllBlocks);
        menu.appendChild(restoreAllButton);
    }
}

// ===========================
// PASTAS
// ===========================
const FOLDER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path></svg>';
const FOLDER_MOVE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><path d="M10 13h6"></path><path d="M14 10.5 16.5 13 14 15.5"></path></svg>';
const PENCIL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>';
const FOLDER_NAME_MAX = 40;
const FOLDER_GOAL_MAX = 200;

function getFolderById(folderId) {
    return state.folders.find(folder => folder.id === folderId) || null;
}

function getActiveFolder() {
    return getFolderById(state.activeFolderId) || state.folders[0] || null;
}

function isBlockInActiveFolder(block) {
    return Boolean(block && (isMyDayBlock(block) || block.folderId === state.activeFolderId));
}

function isBlockShown(block) {
    return !isBlockHidden(block) && isBlockInActiveFolder(block);
}

function getFolderBlocks(folderId) {
    return state.blocks.filter(block => !isMyDayBlock(block) && block.folderId === folderId);
}

// Garante ao menos uma pasta e que todo bloco (exceto "Meu dia") pertença a uma pasta válida.
function ensureFolders() {
    let changed = false;
    if (!Array.isArray(state.folders)) { state.folders = []; changed = true; }
    const validFolders = state.folders.filter(folder => folder && typeof folder.id === 'string' && folder.id);
    if (validFolders.length !== state.folders.length) { state.folders = validFolders; changed = true; }
    state.folders.forEach(folder => {
        const name = String(folder.name || '').trim().slice(0, FOLDER_NAME_MAX) || 'Sem nome';
        const goal = String(folder.goal || '').trim().slice(0, FOLDER_GOAL_MAX);
        if (folder.name !== name) { folder.name = name; changed = true; }
        if (folder.goal !== goal) { folder.goal = goal; changed = true; }
    });
    if (state.folders.length === 0) {
        state.folders.push({ id: genId(), name: 'Geral', goal: '' });
        changed = true;
    }
    const folderIds = new Set(state.folders.map(folder => folder.id));
    state.blocks.forEach(block => {
        if (isMyDayBlock(block)) {
            if ('folderId' in block) { delete block.folderId; changed = true; }
        } else if (!folderIds.has(block.folderId)) {
            block.folderId = state.folders[0].id;
            changed = true;
        }
    });
    if (!folderIds.has(state.activeFolderId)) {
        state.activeFolderId = state.folders[0].id;
        changed = true;
    }
    return changed;
}

function applyBlockVisibility() {
    document.querySelectorAll('.block-card').forEach(card => {
        const block = state.blocks.find(item => item.id === card.dataset.blockId);
        card.hidden = !block || !isBlockShown(block);
    });
    renderHiddenBlocksControl();
}

function switchFolder(folderId) {
    if (!getFolderById(folderId) || folderId === state.activeFolderId) return;
    closeHiddenBlocksMenu();
    state.activeFolderId = folderId;
    saveState();
    applyBlockVisibility();
    if (!prefersReducedMotion()) {
        document.querySelectorAll('.block-card:not([hidden]):not(.my-day-block)').forEach(card => {
            card.classList.add('block-entering');
            card.addEventListener('animationend', () => card.classList.remove('block-entering'), { once: true });
        });
    }
    renderFolderBar();
    document.getElementById('blocks-panel')?.scrollTo({ top: 0 });
}

function renderFolderBar() {
    const tabsEl = document.getElementById('folder-tabs');
    const goalEl = document.getElementById('folder-goal');
    if (!tabsEl || !goalEl) return;
    tabsEl.replaceChildren();

    state.folders.forEach(folder => {
        const isActive = folder.id === state.activeFolderId;
        const tab = document.createElement('div');
        tab.className = 'folder-tab' + (isActive ? ' active' : '');

        const selectBtn = document.createElement('button');
        selectBtn.type = 'button';
        selectBtn.className = 'folder-tab-select';
        selectBtn.setAttribute('role', 'tab');
        selectBtn.setAttribute('aria-selected', String(isActive));
        selectBtn.title = folder.goal ? `${folder.name} — ${folder.goal}` : folder.name;
        const name = document.createElement('span');
        name.className = 'folder-tab-name';
        name.textContent = folder.name;
        const count = document.createElement('span');
        count.className = 'folder-tab-count';
        count.textContent = getFolderBlocks(folder.id).length;
        selectBtn.insertAdjacentHTML('afterbegin', FOLDER_ICON);
        selectBtn.append(name, count);
        selectBtn.addEventListener('click', () => switchFolder(folder.id));
        tab.appendChild(selectBtn);

        if (isActive) {
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'folder-tab-edit';
            editBtn.title = 'Editar pasta';
            editBtn.setAttribute('aria-label', `Editar a pasta ${folder.name}`);
            editBtn.innerHTML = PENCIL_ICON;
            editBtn.addEventListener('click', () => openFolderDialog(folder));
            tab.appendChild(editBtn);
        }
        tabsEl.appendChild(tab);
    });

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'folder-add-btn';
    addBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>Nova pasta</span>';
    addBtn.addEventListener('click', () => openFolderDialog(null));
    tabsEl.appendChild(addBtn);

    const activeFolder = getActiveFolder();
    goalEl.replaceChildren();
    if (activeFolder?.goal) {
        const label = document.createElement('strong');
        label.textContent = 'Objetivo: ';
        goalEl.append(label, activeFolder.goal);
        goalEl.hidden = false;
    } else {
        goalEl.hidden = true;
    }
    updateFolderToggle();
    const folderDropdown = document.getElementById('folder-dropdown');
    if (folderDropdown?.classList.contains('open')) positionCompactPanel(folderDropdown);
}

function initFolderBar() {
    renderFolderBar();
}

function createFolder(name, goal) {
    const folder = { id: genId(), name, goal };
    state.folders.push(folder);
    saveState();
    switchFolder(folder.id);
    showToast(`Pasta “${name}” criada.`);
}

function updateFolder(folder, name, goal) {
    folder.name = name;
    folder.goal = goal;
    saveState();
    renderFolderBar();
}

function deleteFolder(folderId, targetFolderId) {
    const folder = getFolderById(folderId);
    const target = getFolderById(targetFolderId);
    if (!folder || state.folders.length <= 1) return;
    const blocks = getFolderBlocks(folderId);
    if (blocks.length > 0 && (!target || target.id === folderId)) return;
    blocks.forEach(block => { block.folderId = target.id; });
    state.folders = state.folders.filter(item => item.id !== folderId);
    if (state.activeFolderId === folderId) state.activeFolderId = (target || state.folders[0]).id;
    saveState();
    applyBlockVisibility();
    renderFolderBar();
    showToast(blocks.length > 0
        ? `Pasta “${folder.name}” excluída. ${blocks.length} bloco(s) movido(s) para “${target.name}”.`
        : `Pasta “${folder.name}” excluída.`);
}

function moveBlockToFolder(blockId, folderId) {
    const block = state.blocks.find(item => item.id === blockId);
    const folder = getFolderById(folderId);
    if (!block || !folder || isMyDayBlock(block) || block.folderId === folderId) return;
    const card = document.querySelector(`.block-card[data-block-id="${blockId}"]`);
    const positions = captureLayout('.block-card:not([hidden])');
    block.folderId = folderId;
    saveState();
    const finish = () => {
        applyBlockVisibility();
        animateLayoutFrom(positions);
        renderFolderBar();
    };
    if (card && !card.hidden && !prefersReducedMotion()) {
        card.classList.add('block-removing');
        window.setTimeout(() => { card.classList.remove('block-removing'); finish(); }, 190);
    } else {
        finish();
    }
    showToast(`Bloco “${block.title}” movido para “${folder.name}”.`);
}

function closeFolderMoveMenu() {
    document.querySelectorAll('.folder-move-menu').forEach(menu => menu.closePicker?.() || menu.remove());
}

function toggleFolderMoveMenu(block, anchor) {
    const openMenu = document.querySelector('.folder-move-menu');
    const wasOpenForThisBlock = openMenu?.dataset.blockId === block.id;
    closeFolderMoveMenu();
    if (wasOpenForThisBlock) return;

    const menu = document.createElement('div');
    menu.className = 'folder-move-menu';
    menu.dataset.blockId = block.id;
    menu.setAttribute('role', 'menu');
    const title = document.createElement('div');
    title.className = 'folder-move-title';
    title.textContent = 'Mover bloco para';
    menu.appendChild(title);

    const otherFolders = state.folders.filter(folder => folder.id !== block.folderId);
    otherFolders.forEach(folder => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'folder-move-item';
        item.setAttribute('role', 'menuitem');
        item.insertAdjacentHTML('afterbegin', FOLDER_ICON);
        const label = document.createElement('span');
        label.textContent = folder.name;
        item.appendChild(label);
        item.addEventListener('click', () => {
            close();
            moveBlockToFolder(block.id, folder.id);
        });
        menu.appendChild(item);
    });

    const newItem = document.createElement('button');
    newItem.type = 'button';
    newItem.className = 'folder-move-item folder-move-new';
    newItem.setAttribute('role', 'menuitem');
    newItem.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg><span>Nova pasta…</span>';
    newItem.addEventListener('click', () => {
        close();
        openFolderDialog(null, { moveBlockId: block.id });
    });
    menu.appendChild(newItem);

    document.body.appendChild(menu);
    const anchorRect = anchor.getBoundingClientRect();
    const menuRect = menu.getBoundingClientRect();
    let top = anchorRect.bottom + 4;
    if (top + menuRect.height > window.innerHeight - 8) top = Math.max(8, anchorRect.top - menuRect.height - 4);
    const left = Math.min(window.innerWidth - menuRect.width - 8, Math.max(8, anchorRect.right - menuRect.width));
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;

    const close = () => {
        menu.remove();
        document.removeEventListener('click', closeHandler, true);
        document.removeEventListener('keydown', escapeHandler, true);
        window.removeEventListener('resize', close);
        window.removeEventListener('scroll', close, true);
    };
    menu.closePicker = () => { close(); return true; };
    const closeHandler = event => {
        if (!menu.contains(event.target) && !anchor.contains(event.target)) close();
    };
    const escapeHandler = event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            close();
            anchor.focus();
        }
    };
    window.setTimeout(() => {
        document.addEventListener('click', closeHandler, true);
        document.addEventListener('keydown', escapeHandler, true);
        window.addEventListener('resize', close);
        window.addEventListener('scroll', close, true);
    }, 10);
    menu.querySelector('.folder-move-item')?.focus({ preventScroll: true });
}

// Janela para criar, editar e excluir pastas.
function openFolderDialog(folder, options = {}) {
    document.getElementById('folder-dialog-overlay')?.remove();
    const isEdit = Boolean(folder);

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay open folder-dialog-overlay';
    overlay.id = 'folder-dialog-overlay';
    const box = document.createElement('form');
    box.className = 'modal-box folder-dialog';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-labelledby', 'folder-dialog-title');
    box.noValidate = true;
    overlay.appendChild(box);

    const close = () => {
        overlay.remove();
        document.removeEventListener('keydown', escapeHandler, true);
    };
    const escapeHandler = event => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close();
        }
    };

    const renderForm = () => {
        box.replaceChildren();
        const title = document.createElement('div');
        title.className = 'modal-title';
        title.id = 'folder-dialog-title';
        title.textContent = isEdit ? 'Editar pasta' : 'Nova pasta';

        const nameField = document.createElement('label');
        nameField.className = 'folder-field';
        const nameLabel = document.createElement('span');
        nameLabel.textContent = 'Nome';
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.maxLength = FOLDER_NAME_MAX;
        nameInput.placeholder = 'Ex.: Trabalho, Pessoal, Estudos';
        nameInput.value = folder?.name || '';
        nameInput.required = true;
        nameField.append(nameLabel, nameInput);

        const goalField = document.createElement('label');
        goalField.className = 'folder-field';
        const goalLabel = document.createElement('span');
        goalLabel.textContent = 'Objetivo';
        const goalInput = document.createElement('textarea');
        goalInput.rows = 3;
        goalInput.maxLength = FOLDER_GOAL_MAX;
        goalInput.placeholder = 'Para que serve esta pasta? (opcional)';
        goalInput.value = folder?.goal || '';
        goalField.append(goalLabel, goalInput);

        const error = document.createElement('div');
        error.className = 'folder-field-error';
        error.hidden = true;
        error.textContent = 'Dê um nome para a pasta.';

        const actions = document.createElement('div');
        actions.className = 'modal-actions folder-dialog-actions';
        if (isEdit) {
            const deleteBtn = document.createElement('button');
            deleteBtn.type = 'button';
            deleteBtn.className = 'modal-btn folder-delete-btn';
            deleteBtn.textContent = 'Excluir pasta';
            if (state.folders.length <= 1) {
                deleteBtn.disabled = true;
                deleteBtn.title = 'É preciso ter pelo menos uma pasta.';
            }
            deleteBtn.addEventListener('click', renderDeleteConfirm);
            actions.appendChild(deleteBtn);
        }
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'modal-btn';
        cancelBtn.textContent = 'Cancelar';
        cancelBtn.addEventListener('click', close);
        const saveBtn = document.createElement('button');
        saveBtn.type = 'submit';
        saveBtn.className = 'modal-btn primary';
        saveBtn.textContent = isEdit ? 'Salvar' : 'Criar pasta';
        actions.append(cancelBtn, saveBtn);

        box.append(title, nameField, goalField, error, actions);
        box.onsubmit = event => {
            event.preventDefault();
            const name = nameInput.value.trim().slice(0, FOLDER_NAME_MAX);
            const goal = goalInput.value.trim().slice(0, FOLDER_GOAL_MAX);
            if (!name) {
                error.hidden = false;
                nameInput.focus();
                return;
            }
            close();
            if (isEdit) {
                updateFolder(folder, name, goal);
                return;
            }
            createFolder(name, goal);
            if (options.moveBlockId) moveBlockToFolder(options.moveBlockId, state.activeFolderId);
        };
        nameInput.addEventListener('input', () => { error.hidden = true; });
        window.requestAnimationFrame(() => nameInput.focus());
    };

    const renderDeleteConfirm = () => {
        const blocks = getFolderBlocks(folder.id);
        const otherFolders = state.folders.filter(item => item.id !== folder.id);
        box.replaceChildren();
        const title = document.createElement('div');
        title.className = 'modal-title';
        title.id = 'folder-dialog-title';
        title.textContent = `Excluir a pasta “${folder.name}”?`;
        const text = document.createElement('div');
        text.className = 'modal-text';
        let targetSelect = null;
        if (blocks.length > 0) {
            text.textContent = `Ela tem ${blocks.length} bloco(s). Para não perder nada, eles serão movidos para outra pasta.`;
            const field = document.createElement('label');
            field.className = 'folder-field';
            const label = document.createElement('span');
            label.textContent = 'Mover os blocos para';
            targetSelect = document.createElement('select');
            otherFolders.forEach(item => {
                const option = document.createElement('option');
                option.value = item.id;
                option.textContent = item.name;
                targetSelect.appendChild(option);
            });
            field.append(label, targetSelect);
            box.append(title, text, field);
        } else {
            text.textContent = 'A pasta está vazia e será excluída.';
            box.append(title, text);
        }
        const actions = document.createElement('div');
        actions.className = 'modal-actions';
        const backBtn = document.createElement('button');
        backBtn.type = 'button';
        backBtn.className = 'modal-btn';
        backBtn.textContent = 'Voltar';
        backBtn.addEventListener('click', renderForm);
        const confirmBtn = document.createElement('button');
        confirmBtn.type = 'submit';
        confirmBtn.className = 'modal-btn danger';
        confirmBtn.textContent = 'Excluir pasta';
        actions.append(backBtn, confirmBtn);
        box.appendChild(actions);
        box.onsubmit = event => {
            event.preventDefault();
            close();
            deleteFolder(folder.id, targetSelect ? targetSelect.value : otherFolders[0]?.id);
        };
        window.requestAnimationFrame(() => (targetSelect || backBtn).focus());
    };

    overlay.addEventListener('click', event => {
        if (event.target === overlay) close();
    });
    document.addEventListener('keydown', escapeHandler, true);
    renderForm();
    document.body.appendChild(overlay);
}

function minimizeBlock(blockId) {
    const block = state.blocks.find(item => item.id === blockId);
    const card = document.querySelector(`.block-card[data-block-id="${blockId}"]`);
    if (!block || !card || isBlockHidden(block)) return;

    const positions = captureLayout('.block-card:not([hidden])');
    state.hiddenBlockIds.push(blockId);
    card.hidden = true;
    saveState();
    renderHiddenBlocksControl();
    animateLayoutFrom(positions);
    showToast(`Bloco “${block.title}” ocultado.`);
}

function restoreBlock(blockId) {
    const block = state.blocks.find(item => item.id === blockId);
    const card = document.querySelector(`.block-card[data-block-id="${blockId}"]`);
    if (!block || !card || !isBlockHidden(block)) return;

    const positions = captureLayout('.block-card:not([hidden])');
    state.hiddenBlockIds = state.hiddenBlockIds.filter(id => id !== blockId);
    card.hidden = false;
    if (!prefersReducedMotion()) {
        card.classList.add('block-entering');
        card.addEventListener('animationend', () => card.classList.remove('block-entering'), { once: true });
    }
    saveState();
    renderHiddenBlocksControl();
    closeHiddenBlocksMenu();
    animateLayoutFrom(positions);
    showToast(`Bloco “${block.title}” voltou para a tela.`);
}

function restoreAllBlocks() {
    const positions = captureLayout('.block-card:not([hidden])');
    // Só os blocos da pasta aberta (e o "Meu dia") voltam; os ocultos de outras pastas continuam ocultos.
    state.hiddenBlockIds = state.hiddenBlockIds.filter(id => {
        const block = state.blocks.find(item => item.id === id);
        return block && !isBlockInActiveFolder(block);
    });
    applyBlockVisibility();
    saveState();
    animateLayoutFrom(positions);
    showToast('Todos os blocos voltaram para a tela.');
}

function initHiddenBlocksControl() {
    const control = document.getElementById('hidden-blocks-control');
    const toggle = document.getElementById('hidden-blocks-toggle');
    const menu = document.getElementById('hidden-blocks-menu');
    if (!control || !toggle || !menu) return;

    toggle.addEventListener('click', () => {
        const willOpen = menu.hidden;
        menu.hidden = !willOpen;
        toggle.setAttribute('aria-expanded', String(willOpen));
        if (willOpen) positionHiddenBlocksMenu();
    });
    document.addEventListener('click', event => {
        if (!control.contains(event.target)) closeHiddenBlocksMenu();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeHiddenBlocksMenu();
    });
    window.addEventListener('resize', closeHiddenBlocksMenu);
}

function renderBlock(block, options = {}) {
    const colors = getBlockCSSVars(block.colorVar);
    if (isMyDayBlock(block)) {
        colors.dot = 'var(--my-day)';
        colors.bg = 'var(--my-day-bg)';
        colors.border = 'var(--my-day-border)';
    }

    const card = document.createElement('div');
    card.className = 'block-card';
    card.classList.toggle('my-day-block', isMyDayBlock(block));
    card.classList.toggle('block-locked', block.locked === true);
    card.dataset.blockId = block.id;
    card.hidden = !isBlockShown(block);
    // O arraste por ponteiro mantém a roda do mouse disponível durante a ação.
    card.draggable = false;
    card.style.borderTopColor = colors.dot;
    card.style.borderTopWidth = '3px';

    if (options.animateEntry && !prefersReducedMotion()) {
        card.classList.add('block-entering');
        card.addEventListener('animationend', () => card.classList.remove('block-entering'), { once: true });
    }

    const canStartBlockPointerDrag = (target) => !isMyDayBlock(block) && block.locked !== true && (
        target.closest('.block-title') || !target.closest(
            'input, textarea, button, .block-color-dot, .color-picker, .task-card'
        )
    ) && !card.querySelector('.task-text-input');

    card.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || !canStartBlockPointerDrag(e.target)) return;
        blockPointerDrag = {
            blockId: block.id,
            card,
            pointerId: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            active: false,
        };
        card.setPointerCapture(e.pointerId);
    });

    card.addEventListener('pointermove', (e) => {
        if (!blockPointerDrag || blockPointerDrag.card !== card || blockPointerDrag.pointerId !== e.pointerId) return;

        if (!blockPointerDrag.active) {
            const distance = Math.hypot(e.clientX - blockPointerDrag.startX, e.clientY - blockPointerDrag.startY);
            if (distance < 6) return;
            blockPointerDrag.active = true;
            card.classList.add('dragging-block');
            dragData = { blockId: block.id };
        }

        e.preventDefault();
        updateBlockDragAutoScroll(e.clientX, e.clientY);
        previewBlockDrop(document.getElementById('blocks-panel'), e.clientX, e.clientY);
    });

    const finishBlockPointerDrag = (e, shouldCommit) => {
        if (!blockPointerDrag || blockPointerDrag.card !== card || blockPointerDrag.pointerId !== e.pointerId) return;
        const wasActive = blockPointerDrag.active;
        if (card.hasPointerCapture(e.pointerId)) card.releasePointerCapture(e.pointerId);
        blockPointerDrag = null;
        if (!wasActive) return;

        stopBlockDragAutoScroll();
        if (shouldCommit && pendingDrop) commitDrop(e);
        card.classList.remove('dragging-block');
        dragData = null;
        clearAllDragOver();
        rebuildStateFromDOM();
    };

    card.addEventListener('pointerup', (e) => finishBlockPointerDrag(e, true));
    card.addEventListener('pointercancel', (e) => finishBlockPointerDrag(e, false));

    // Header
    const header = document.createElement('div');
    header.className = 'block-header';

    const headerLeft = document.createElement('div');
    headerLeft.className = 'block-header-left';

    const dot = document.createElement('div');
    dot.className = 'block-color-dot';
    dot.style.background = colors.dot;
    dot.title = isMyDayBlock(block) ? 'Meu dia é um bloco fixo' : 'Mudar cor do bloco';
    if (isMyDayBlock(block)) {
        dot.classList.add('my-day-icon');
        dot.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.25" fill="currentColor" stroke="none"></circle><path d="M12 2.75v2M12 19.25v2M4.75 12h-2M21.25 12h-2M5.46 5.46 6.88 6.88M17.12 17.12l1.42 1.42M18.54 5.46l-1.42 1.42M6.88 17.12l-1.42 1.42"></path></svg>';
    }

    if (!isMyDayBlock(block)) dot.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.color-picker').forEach(p => p.remove());

        const picker = document.createElement('div');
        picker.className = 'color-picker';

        BLOCK_COLORS.forEach(colorVar => {
            const item = document.createElement('div');
            item.className = 'color-picker-item';
            item.style.background = `var(--block-${colorVar})`;
            if (block.colorVar === colorVar) {
                item.style.borderColor = 'var(--text)';
            }
            item.addEventListener('click', (ev) => {
                ev.stopPropagation();
                block.colorVar = colorVar;
                saveState();
                picker.remove();
                refreshBlockAppearance(block);
            });
            picker.appendChild(item);
        });

        headerLeft.style.position = 'relative';
        headerLeft.appendChild(picker);

        const closeHandler = (ev) => {
            if (!picker.contains(ev.target) && ev.target !== dot) {
                picker.remove();
                document.removeEventListener('click', closeHandler, true);
            }
        };
        setTimeout(() => document.addEventListener('click', closeHandler, true), 10);
    });

    const titleInput = document.createElement('input');
    titleInput.type = 'text';
    titleInput.className = 'block-title';
    titleInput.value = block.title;
    titleInput.readOnly = isMyDayBlock(block);
    if (isMyDayBlock(block)) titleInput.title = 'Meu dia é um bloco fixo';
    titleInput.addEventListener('change', () => {
        block.title = titleInput.value.trim() || 'Sem TÃ­tulo';
        saveState();
    });
    titleInput.addEventListener('blur', () => {
        if (!titleInput.value.trim()) {
            titleInput.value = block.title;
        }
    });

    headerLeft.appendChild(dot);
    headerLeft.appendChild(titleInput);

    const count = document.createElement('span');
    count.className = 'block-count';
    
    const visibleTasks = block.tasks.filter(taskMatchesCurrentView);
    count.textContent = visibleTasks.length;

    const actions = document.createElement('div');
    actions.className = 'block-actions';

    // Focus button (in header for compact view)
    const focusBtn = document.createElement('button');
    focusBtn.className = 'block-action-btn';
    focusBtn.title = 'Focar neste bloco';
    focusBtn.setAttribute('aria-label', `Focar no bloco ${block.title}`);
    focusBtn.innerHTML = FOCUS_ICON;
    focusBtn.addEventListener('click', () => focusOnBlock(block));

    const minimizeBtn = document.createElement('button');
    minimizeBtn.className = 'block-action-btn';
    minimizeBtn.type = 'button';
    minimizeBtn.title = 'Ocultar bloco da tela principal';
    minimizeBtn.setAttribute('aria-label', `Ocultar o bloco ${block.title}`);
    minimizeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path></svg>';
    minimizeBtn.addEventListener('click', () => minimizeBlock(block.id));

    const lockBtn = document.createElement('button');
    lockBtn.className = 'block-action-btn block-lock-btn';
    lockBtn.type = 'button';
    const updateLockBtn = () => {
        const locked = block.locked === true;
        lockBtn.innerHTML = locked ? LOCK_ICON_CLOSED : LOCK_ICON_OPEN;
        lockBtn.title = locked ? 'Bloco travado — clique para destravar' : 'Travar posição do bloco';
        lockBtn.setAttribute('aria-label', locked ? `Destravar o bloco ${block.title}` : `Travar a posição do bloco ${block.title}`);
        lockBtn.setAttribute('aria-pressed', String(locked));
        card.classList.toggle('block-locked', locked);
    };
    updateLockBtn();
    lockBtn.addEventListener('click', () => {
        if (block.locked === true) delete block.locked;
        else block.locked = true;
        saveState();
        updateLockBtn();
        showToast(block.locked ? `Bloco “${block.title}” travado.` : `Bloco “${block.title}” destravado.`);
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'block-action-btn danger';
    deleteBtn.title = 'Remover bloco';
    deleteBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';
    deleteBtn.addEventListener('click', () => deleteBlock(block.id));

    const moveFolderBtn = document.createElement('button');
    moveFolderBtn.className = 'block-action-btn block-move-folder-btn';
    moveFolderBtn.type = 'button';
    moveFolderBtn.title = 'Mover para outra pasta';
    moveFolderBtn.setAttribute('aria-label', `Mover o bloco ${block.title} para outra pasta`);
    moveFolderBtn.setAttribute('aria-haspopup', 'menu');
    moveFolderBtn.innerHTML = FOLDER_MOVE_ICON;
    moveFolderBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleFolderMoveMenu(block, moveFolderBtn);
    });

    actions.appendChild(count);
    if (!isMyDayBlock(block)) actions.appendChild(lockBtn);
    if (!isMyDayBlock(block)) actions.appendChild(moveFolderBtn);
    actions.appendChild(minimizeBtn);
    actions.appendChild(focusBtn);
    if (!isMyDayBlock(block)) actions.appendChild(deleteBtn);

    header.appendChild(headerLeft);
    header.appendChild(actions);

    // Tasks area
    const tasksArea = document.createElement('div');
    tasksArea.className = 'block-tasks';
    renderTaskCollection(tasksArea, block.tasks, { type: 'block', blockId: block.id });

    // Footer with focus button and quick add input
    const footer = document.createElement('div');
    footer.className = 'block-footer';
    
    const quickAddContainer = document.createElement('div');
    quickAddContainer.className = 'block-quick-add';
    quickAddContainer.style.display = 'flex';
    quickAddContainer.style.alignItems = 'center';
    quickAddContainer.style.gap = '8px';
    quickAddContainer.style.marginBottom = '12px';

    const quickAddInput = document.createElement('textarea');
    quickAddInput.rows = 1;
    quickAddInput.placeholder = '+ Adicionar tarefa...';
    quickAddInput.style.flex = '1';
    quickAddInput.style.padding = '8px 12px';
    quickAddInput.style.border = '1px solid var(--border)';
    quickAddInput.style.borderRadius = 'var(--radius-sm)';
    quickAddInput.style.background = 'var(--bg)';
    quickAddInput.style.color = 'var(--text)';
    quickAddInput.style.fontSize = '13px';
    quickAddInput.style.lineHeight = '1.4';
    quickAddInput.style.resize = 'none';
    quickAddInput.style.overflowY = 'auto';
    quickAddInput.style.maxHeight = '96px';
    quickAddInput.addEventListener('input', () => autoResizeTextArea(quickAddInput));
    
    quickAddInput.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || e.shiftKey) return;
        e.preventDefault();
        if (!quickAddInput.value.trim()) return;
        sequenceViewBlockIds.delete(block.id);
        const newTask = createTaskForBlock(block, quickAddInput.value);
        block.tasks.push(newTask);
        saveState();
        quickAddInput.value = '';
        autoResizeTextArea(quickAddInput);
        refreshTaskContainerState({ type: 'block', blockId: block.id }, { animateNew: true });
        quickAddInput.focus();
    });

    const quickAddBtn = document.createElement('button');
    quickAddBtn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>';
    quickAddBtn.style.background = 'var(--primary)';
    quickAddBtn.style.color = 'white';
    quickAddBtn.style.border = 'none';
    quickAddBtn.style.borderRadius = 'var(--radius-sm)';
    quickAddBtn.style.width = '32px';
    quickAddBtn.style.height = '32px';
    quickAddBtn.style.display = 'flex';
    quickAddBtn.style.alignItems = 'center';
    quickAddBtn.style.justifyContent = 'center';
    quickAddBtn.style.cursor = 'pointer';

    quickAddBtn.addEventListener('click', () => {
        if (quickAddInput.value.trim()) {
            sequenceViewBlockIds.delete(block.id);
            const newTask = createTaskForBlock(block, quickAddInput.value);
            block.tasks.push(newTask);
            saveState();
            quickAddInput.value = '';
            autoResizeTextArea(quickAddInput);
            refreshTaskContainerState({ type: 'block', blockId: block.id }, { animateNew: true });
            quickAddInput.focus();
        }
    });

    quickAddContainer.appendChild(quickAddInput);
    quickAddContainer.appendChild(quickAddBtn);

    footer.appendChild(quickAddContainer);

    card.appendChild(header);
    card.appendChild(tasksArea);
    card.appendChild(footer);

    // Drop zone events
    card.addEventListener('dragover', (e) => {
        if (!dragData || !dragData.taskId) return;
        // Na aba "Sequência" a lista é parcial; soltar tarefas aqui só na aba "Todas".
        if (isBlockInSequenceView(block.id)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        card.classList.add('drag-over');

        const container = card.querySelector('.block-tasks');
        if (container) {
            const afterElement = getDragAfterElement(container, e.clientY);
            const dragging = document.querySelector('.dragging');
            if (dragging) {
                const last = container.querySelector('.task-card:last-child');
                previewDrop(container, afterElement, afterElement || last || container, !afterElement);
            }
        }
    });

    card.addEventListener('dragleave', (e) => {
        if (!card.contains(e.relatedTarget)) {
            card.classList.remove('drag-over');
            if (pendingDrop && pendingDrop.container === card.querySelector('.block-tasks')) clearAllDragOver();
        }
    });

    card.addEventListener('drop', (e) => {
        if (dragData && dragData.taskId && !isBlockInSequenceView(block.id)) commitDrop(e);
    });

    return card;
}

async function deleteBlock(blockId) {
    const block = state.blocks.find(b => b.id === blockId);
    if (!block) return;
    if (isMyDayBlock(block)) {
        showToast('Meu dia é um bloco fixo e não pode ser removido.');
        return;
    }

    if (block.tasks.length > 0) {
        const confirmed = await showModal(
            'Remover bloco',
            `O bloco "${block.title}" tem ${block.tasks.length} tarefa(s). As tarefas serÃ£o movidas de volta para o Inbox. Deseja continuar?`
        );
        if (!confirmed) return;
        // Move tasks back to inbox
        state.inbox.push(...block.tasks);
    }

    state.blocks = state.blocks.filter(b => b.id !== blockId);
    state.hiddenBlockIds = state.hiddenBlockIds.filter(id => id !== blockId);
    saveState();
    renderFolderBar();
    const blockCard = document.querySelector(`.block-card[data-block-id="${blockId}"]`);
    animateRemoval(blockCard, 'block-removing', () => {
        refreshTaskContainerState({ type: 'inbox', blockId: null }, { animateNew: true });
    });
}

function addBlock() {
    const colorVar = BLOCK_COLORS[nextColorIndex % BLOCK_COLORS.length];
    nextColorIndex++;
    const block = {
        id: genId(),
        title: `Bloco ${state.blocks.length + 1}`,
        colorVar: colorVar,
        tasks: [],
        folderId: state.activeFolderId,
    };
    state.blocks.push(block);
    saveState();
    const blocksPanel = document.getElementById('blocks-panel');
    const addButton = blocksPanel.querySelector('.add-block-card');
    blocksPanel.insertBefore(renderBlock(block, { animateEntry: true }), addButton || null);
    renderFolderBar();
}

function focusOnBlock(block) {
    const incompleteTasks = block.tasks.filter(t => !t.completed);
    if (incompleteTasks.length === 0) {
        alert('NÃ£o hÃ¡ tarefas pendentes neste bloco.');
        return;
    }
    // Save tasks to shared localStorage for Focus app
    const focusState = {
        tasks: incompleteTasks,
        currentIndex: 0,
        blockId: block.id,
        blockTitle: block.title,
        fromOrganizer: true
    };
    if (window.FocusCloud?.writeLocalState) {
        window.FocusCloud.writeLocalState(FOCUS_HANDOFF_KEY, focusState);
    } else {
        localStorage.setItem(FOCUS_HANDOFF_KEY, JSON.stringify(focusState));
    }
    window.FocusCloud?.scheduleFocusSave(focusState);
    window.location.href = 'index.html?mode=focus&from=organizer';
}

function getTasksForLocation(location) {
    if (!location || location.type === 'unknown') return [];
    if (location.type === 'inbox') return state.inbox;
    const block = state.blocks.find(item => item.id === location.blockId);
    return block ? block.tasks : [];
}

function getTaskContainerForLocation(location) {
    if (!location || location.type === 'unknown') return null;
    if (location.type === 'inbox') return document.getElementById('inbox-tasks');
    return document.querySelector(`.block-card[data-block-id="${location.blockId}"] .block-tasks`);
}

function appendEmptyTaskState(container, location) {
    if (location.type === 'inbox') {
        const empty = document.createElement('div');
        empty.className = 'inbox-empty';
        empty.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg><span>Nenhuma tarefa no inbox.<br>Digite acima para adicionar.</span>';
        container.appendChild(empty);
        return;
    }

    const empty = document.createElement('div');
    empty.className = 'block-empty';
    empty.textContent = 'Arraste tarefas aqui';
    container.appendChild(empty);
}

function refreshTaskContainerState(location, options = {}) {
    const container = getTaskContainerForLocation(location);
    if (!container) return;

    const tasks = getTasksForLocation(location);
    renderTaskCollection(container, tasks, location, options);
    refreshTaskVisibility();
}

function refreshTaskContainersState() {
    refreshTaskContainerState({ type: 'inbox', blockId: null });
    state.blocks.forEach(block => {
        refreshTaskContainerState({ type: 'block', blockId: block.id });
    });
}

function refreshTaskCard(task) {
    const currentCard = document.querySelector(`.task-card[data-task-id="${task.id}"]`);
    if (currentCard) currentCard.replaceWith(renderTaskCard(task));

    if (currentEditingTask && currentEditingTask.id === task.id) {
        refreshSidePanel();
    }

    refreshTaskVisibility();
}

function refreshBlockAppearance(block) {
    const blockCard = document.querySelector(`.block-card[data-block-id="${block.id}"]`);
    if (!blockCard) return;
    const colors = getBlockCSSVars(block.colorVar);
    blockCard.style.borderTopColor = colors.dot;
    const dot = blockCard.querySelector('.block-color-dot');
    if (dot) dot.style.background = colors.dot;
}

function refreshTaskVisibility() {
    document.querySelectorAll('.task-card').forEach(card => {
        const task = getTaskById(card.dataset.taskId);
        // Na aba "Sequência" todas as sequenciadas aparecem, independentemente do filtro de datas.
        const inSequenceView = Boolean(card.closest('.block-tasks.sequence-view'));
        card.classList.toggle('hidden-by-filter', !task || (!inSequenceView && !taskMatchesCurrentView(task)));
    });

    state.blocks.forEach(block => {
        const blockCard = document.querySelector(`.block-card[data-block-id="${block.id}"]`);
        const count = blockCard?.querySelector('.block-actions > .block-count');
        if (count) count.textContent = block.tasks.filter(taskMatchesCurrentView).length;
    });

    document.getElementById('inbox-count').textContent = state.inbox.length;
    updateInboxArrivalsCount();
    document.querySelectorAll('.completed-tasks-section').forEach(section => {
        const visibleCount = section.querySelectorAll('.task-card:not(.hidden-by-filter)').length;
        const count = section.querySelector('.completed-tasks-count');
        if (count) count.textContent = visibleCount;
        section.hidden = visibleCount === 0;
    });
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.filter === state.activeFilter);
    });
    updateWeekdayFilterLabel();
}

function updateWeekdayFilterLabel() {
    const toggle = document.getElementById('weekday-filter-toggle');
    const label = document.getElementById('weekday-filter-label');
    if (!toggle || !label) return;
    const labels = { segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta', quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado', domingo: 'Domingo' };
    label.textContent = labels[state.activeFilter] ? `Dias: ${labels[state.activeFilter]}` : 'Dias da semana';
    updateFilterToggle();
}

// ===========================
// LAYOUT DOS BLOCOS EM COLUNAS (masonry)
// ===========================
// Cada bloco fica na coluna da sua posição (1º, 2º, 3º... e volta à 1ª) e logo abaixo do
// bloco de cima; quando um bloco cresce, os de baixo descem junto. A grade usa linhas de
// 2px e cada bloco ocupa quantas linhas precisar para a própria altura + o espaçamento.
const MASONRY_ROW_UNIT = 2;
let masonryFrame = null;
let masonryResizeObserver = null;

function getMasonryItems(panel) {
    return [...panel.children].filter(element =>
        (element.classList.contains('block-card') || element.classList.contains('add-block-card')) && !element.hidden);
}

function layoutBlocksMasonry() {
    masonryFrame = null;
    const panel = document.getElementById('blocks-panel');
    if (!panel) return;
    const items = getMasonryItems(panel);
    const panelStyle = getComputedStyle(panel);
    const columns = panelStyle.gridTemplateColumns.split(' ').filter(Boolean).length;
    if (columns <= 1) {
        panel.classList.remove('blocks-masonry');
        items.forEach(element => { element.style.gridColumn = ''; element.style.gridRowEnd = ''; });
        return;
    }
    panel.classList.add('blocks-masonry');
    const gap = parseFloat(panelStyle.columnGap) || 0;
    items.forEach((element, index) => {
        element.style.gridColumn = String((index % columns) + 1);
        const span = Math.max(1, Math.ceil((element.offsetHeight + gap) / MASONRY_ROW_UNIT));
        element.style.gridRowEnd = `span ${span}`;
    });
}

function scheduleBlocksMasonry() {
    if (masonryFrame !== null) return;
    masonryFrame = requestAnimationFrame(layoutBlocksMasonry);
}

function observeMasonryItems() {
    const panel = document.getElementById('blocks-panel');
    if (!panel || !masonryResizeObserver) return;
    masonryResizeObserver.disconnect();
    masonryResizeObserver.observe(panel);
    getMasonryItems(panel).forEach(element => masonryResizeObserver.observe(element));
}

function initBlocksMasonry() {
    const panel = document.getElementById('blocks-panel');
    if (!panel || masonryResizeObserver) return;
    masonryResizeObserver = new ResizeObserver(scheduleBlocksMasonry);
    // Blocos criados, removidos, reordenados, minimizados ou trocados de pasta.
    new MutationObserver(() => {
        observeMasonryItems();
        scheduleBlocksMasonry();
    }).observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    window.addEventListener('resize', scheduleBlocksMasonry);
    observeMasonryItems();
    scheduleBlocksMasonry();
}

// ===========================
// INITIAL RENDER
// ===========================
function renderInitialView() {
    // Render blocks
    const blocksPanel = document.getElementById('blocks-panel');
    blocksPanel.innerHTML = '';

    state.blocks.forEach(block => {
        blocksPanel.appendChild(renderBlock(block));
    });

    // Add block button
    const addBtn = document.createElement('button');
    addBtn.className = 'add-block-card';
    addBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg> Novo Bloco';
    addBtn.addEventListener('click', addBlock);
    blocksPanel.appendChild(addBtn);
    renderHiddenBlocksControl();

    blocksPanel.ondragover = (e) => {
        if (dragData && dragData.blockId) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            updateBlockDragAutoScroll(e.clientX, e.clientY);
            previewBlockDrop(blocksPanel, e.clientX, e.clientY);
        }
    };
    blocksPanel.ondrop = (e) => {
        if (dragData && dragData.blockId) {
            stopBlockDragAutoScroll();
            commitDrop(e);
        }
    };

    // Render inbox
    const inboxTasks = document.getElementById('inbox-tasks');
    inboxTasks.innerHTML = '';

    renderTaskCollection(inboxTasks, state.inbox, { type: 'inbox', blockId: null });

    // Update inbox count
    document.getElementById('inbox-count').textContent = state.inbox.length;

    // Update filter bar
    document.querySelectorAll('.filter-chip').forEach(chip => {
        chip.classList.toggle('active', chip.dataset.filter === state.activeFilter);
    });
    refreshTaskVisibility();
    updateWeekdayFilterLabel();
}

// ===========================
// CLEAR DRAG OVER
// ===========================
function clearAllDragOver() {
    document.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
    document.querySelectorAll('.drop-before, .drop-after').forEach(el => el.classList.remove('drop-before', 'drop-after'));
    document.querySelectorAll('.block-swap-target').forEach(el => el.classList.remove('block-swap-target'));
    clearTaskConversionTargets();
    pendingDrop = null;
}

// ===========================
// INBOX DRAG/DROP
// ===========================
const inboxPanel = document.getElementById('inbox-panel');
const btnToggleInbox = document.getElementById('btn-toggle-inbox');

function setInboxOpen(open) {
    inboxPanel.hidden = !open;
    document.getElementById('main').classList.toggle('inbox-collapsed', !open);
    btnToggleInbox.setAttribute('aria-expanded', String(open));
    const label = open ? 'Fechar Inbox' : 'Abrir Inbox';
    btnToggleInbox.setAttribute('aria-label', label);
    btnToggleInbox.title = label;
    if (open) {
        clearInboxArrivals();
        inboxInput.focus();
        autoResizeTextArea(inboxInput);
    } else {
        clearAllDragOver();
        btnToggleInbox.focus();
    }
}

// Tarefas que chegam ao Inbox fechado (etapa promovida, "Mover para Inbox"...) ganham
// um contador no botão, como o da lixeira, até o Inbox ser aberto.
function markInboxArrival(task) {
    if (!inboxPanel.hidden) return;
    task.inboxNew = true;
}

function updateInboxArrivalsCount() {
    const badge = document.getElementById('inbox-new-count');
    if (!badge) return;
    const total = state.inbox.filter(task => task.inboxNew === true).length;
    badge.textContent = total;
    badge.hidden = total === 0;
    const label = inboxPanel.hidden ? 'Abrir Inbox' : 'Fechar Inbox';
    const suffix = total > 0 ? ` (${total} nova${total > 1 ? 's' : ''})` : '';
    btnToggleInbox.title = label + suffix;
    btnToggleInbox.setAttribute('aria-label', label + suffix);
}

function clearInboxArrivals() {
    let changed = false;
    getAllTasks().forEach(task => {
        if (!('inboxNew' in task)) return;
        if (task.inboxNew === true && state.inbox.includes(task)) {
            const card = document.querySelector(`#inbox-tasks .task-card[data-task-id="${task.id}"]`);
            if (card && !prefersReducedMotion()) {
                card.classList.add('inbox-arrival');
                card.addEventListener('animationend', () => card.classList.remove('inbox-arrival'), { once: true });
            }
        }
        delete task.inboxNew;
        changed = true;
    });
    if (changed) saveState();
    updateInboxArrivalsCount();
}

btnToggleInbox.addEventListener('click', () => setInboxOpen(inboxPanel.hidden));
document.getElementById('btn-close-inbox').addEventListener('click', () => setInboxOpen(false));

// Mantém a roda do mouse disponível durante o arraste de um bloco.
document.addEventListener('wheel', scrollBlocksWhileDragging, { passive: false });

inboxPanel.addEventListener('dragover', (e) => {
    if (!dragData || !dragData.taskId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    inboxPanel.classList.add('drag-over');

    const container = document.getElementById('inbox-tasks');
    if (container) {
        const afterElement = getDragAfterElement(container, e.clientY);
        const dragging = document.querySelector('.dragging');
        if (dragging) {
            const last = container.querySelector('.task-card:last-child');
            previewDrop(container, afterElement, afterElement || last || container, !afterElement);
        }
    }
});

inboxPanel.addEventListener('dragleave', (e) => {
    if (!inboxPanel.contains(e.relatedTarget)) {
        inboxPanel.classList.remove('drag-over');
        if (pendingDrop && pendingDrop.container === document.getElementById('inbox-tasks')) clearAllDragOver();
    }
});

inboxPanel.addEventListener('drop', (e) => {
    if (dragData && dragData.taskId) commitDrop(e);
});

// ===========================
// INBOX INPUT
// ===========================
const inboxInput = document.getElementById('inbox-input');
const btnInboxAdd = document.getElementById('btn-inbox-add');

function addInboxTask(text) {
    const normalizedText = normalizeTaskText(text);
    if (!normalizedText) return false;
    state.inbox.push(createTask(normalizedText));
    saveState();
    refreshTaskContainerState({ type: 'inbox', blockId: null }, { animateNew: true });
    return true;
}

function addInboxTasks(text) {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    lines.forEach(line => {
        state.inbox.push(createTask(line));
    });
    if (lines.length > 0) {
        saveState();
        refreshTaskContainerState({ type: 'inbox', blockId: null }, { animateNew: true });
    }
}

btnInboxAdd.addEventListener('click', () => {
    if (addInboxTask(inboxInput.value)) {
        inboxInput.value = '';
        autoResizeTextArea(inboxInput);
        inboxInput.focus();
    }
});

inboxInput.addEventListener('input', () => autoResizeTextArea(inboxInput));
inboxInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (addInboxTask(inboxInput.value)) {
            inboxInput.value = '';
            autoResizeTextArea(inboxInput);
        }
    }
});

// Paste multi-line support
inboxInput.addEventListener('paste', (e) => {
    const pasted = e.clipboardData.getData('text');
    if (pasted.includes('\n')) {
        e.preventDefault();
        const existing = inboxInput.value.trim();
        const allText = existing ? existing + '\n' + pasted : pasted;
        addInboxTasks(allText);
        inboxInput.value = '';
        autoResizeTextArea(inboxInput);
    }
});

// ===========================
// FILTER BAR
// ===========================
document.getElementById('filter-bar').addEventListener('click', (e) => {
    const weekdayToggle = e.target.closest('#weekday-filter-toggle');
    if (weekdayToggle) {
        const weekdayFilter = document.getElementById('weekday-filter');
        const isOpen = weekdayFilter.classList.toggle('open');
        document.body.classList.toggle('weekday-menu-open', isOpen);
        weekdayToggle.setAttribute('aria-expanded', String(isOpen));
        return;
    }
    const chip = e.target.closest('.filter-chip');
    if (!chip || !chip.dataset.filter) return;
    state.activeFilter = chip.dataset.filter;
    saveState();
    refreshTaskVisibility();
    document.getElementById('weekday-filter').classList.remove('open');
    document.body.classList.remove('weekday-menu-open');
    document.getElementById('weekday-filter-toggle').setAttribute('aria-expanded', 'false');
    if (!organizingFilters) setCompactPanelOpen(document.getElementById('filter-dropdown'), false);
});

// ---- Pastas e filtros minimizados: a lista abre ao clicar no botão ----
const FILTER_LABELS = {
    all: 'Todos', important: 'Importantes', atrasadas: 'Atrasadas', hoje: 'Hoje', amanha: 'Amanhã', futuras: 'Futuras',
    segunda: 'Segunda', terca: 'Terça', quarta: 'Quarta', quinta: 'Quinta', sexta: 'Sexta', sabado: 'Sábado', domingo: 'Domingo',
};

function updateFilterToggle() {
    const toggle = document.getElementById('filter-toggle');
    const label = document.getElementById('filter-toggle-label');
    if (!toggle || !label) return;
    const filter = state.activeFilter || 'all';
    label.textContent = FILTER_LABELS[filter] || 'Todos';
    const filtering = filter !== 'all';
    toggle.classList.toggle('has-value', filtering);
    const base = filtering ? `Filtrando: ${label.textContent} — clique para trocar` : 'Filtrar tarefas';
    toggle.title = toggle.dataset.hiddenBlocks ? `${base} · ${toggle.dataset.hiddenBlocks}` : base;
}

function updateFolderToggle() {
    const label = document.getElementById('folder-toggle-label');
    const toggle = document.getElementById('folder-toggle');
    const folder = getActiveFolder();
    if (!label || !toggle || !folder) return;
    label.textContent = folder.name;
    toggle.title = folder.goal ? `${folder.name} — Objetivo: ${folder.goal}` : 'Trocar de pasta';
}

function positionCompactPanel(dropdown) {
    const toggle = dropdown.querySelector('.compact-toggle');
    const panel = dropdown.querySelector('.compact-panel');
    if (!toggle || !panel || panel.hidden) return;
    const rect = toggle.getBoundingClientRect();
    const panelWidth = panel.offsetWidth;
    panel.style.top = `${rect.bottom + 6}px`;
    panel.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - panelWidth - 8))}px`;
}

function setCompactPanelOpen(dropdown, open) {
    if (!dropdown) return;
    const toggle = dropdown.querySelector('.compact-toggle');
    const panel = dropdown.querySelector('.compact-panel');
    if (!toggle || !panel) return;
    if (!open && panel.hidden) return;
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    dropdown.classList.toggle('open', open);
    if (open) {
        positionCompactPanel(dropdown);
        panel.querySelector('.filter-chip.active, .folder-tab.active .folder-tab-select, button')?.focus({ preventScroll: true });
    } else if (dropdown.id === 'filter-dropdown') {
        if (organizingFilters) enableFilterOrdering(false);
        document.getElementById('weekday-filter')?.classList.remove('open');
        document.body.classList.remove('weekday-menu-open');
    }
}

function closeCompactPanels(except = null) {
    document.querySelectorAll('.compact-dropdown').forEach(dropdown => {
        if (dropdown !== except) setCompactPanelOpen(dropdown, false);
    });
}

document.querySelectorAll('.compact-dropdown').forEach(dropdown => {
    dropdown.querySelector('.compact-toggle')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const panel = dropdown.querySelector('.compact-panel');
        closeCompactPanels(dropdown);
        setCompactPanelOpen(dropdown, panel.hidden);
    });
});

// Escolher uma pasta, editar ou criar fecha a lista.
document.getElementById('folder-bar')?.addEventListener('click', (e) => {
    if (e.target.closest('.folder-tab-select, .folder-tab-edit, .folder-add-btn')) {
        setCompactPanelOpen(document.getElementById('folder-dropdown'), false);
    }
});

document.addEventListener('click', (e) => {
    if (e.target.closest('.compact-dropdown')) return;
    closeCompactPanels();
});
document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = document.querySelector('.compact-dropdown.open');
    if (!open) return;
    setCompactPanelOpen(open, false);
    open.querySelector('.compact-toggle')?.focus();
});
window.addEventListener('resize', () => {
    document.querySelectorAll('.compact-dropdown.open').forEach(positionCompactPanel);
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('#weekday-filter')) {
        document.getElementById('weekday-filter').classList.remove('open');
        document.body.classList.remove('weekday-menu-open');
        document.getElementById('weekday-filter-toggle').setAttribute('aria-expanded', 'false');
    }
});

let organizingFilters = false;
let filterDragItem = null;
function applyFilterOrders() {
    const list = document.getElementById('filter-list');
    const hiddenBlocksControl = document.getElementById('hidden-blocks-control');
    const end = hiddenBlocksControl?.parentElement === list ? hiddenBlocksControl : null;
    state.filterOrder.forEach(id => { const item = list.querySelector(`:scope > [data-order-id="${id}"]`); if (item) list.insertBefore(item, end); });
    const menu = document.getElementById('weekday-filter-menu');
    state.weekdayOrder.forEach(id => { const item = menu.querySelector(`[data-order-id="${id}"]`); if (item) menu.appendChild(item); });
}
function saveFilterOrder(container, property) { state[property] = [...container.querySelectorAll(':scope > .filter-orderable')].map(item => item.dataset.orderId); saveState(); }
function enableFilterOrdering(enabled) {
    organizingFilters = enabled; const bar = document.getElementById('filter-list'); const menu = document.getElementById('weekday-filter-menu');
    bar.classList.toggle('organizing-filters', enabled); menu.classList.toggle('organizing-filters', enabled);
    document.querySelectorAll('.filter-orderable').forEach(item => item.draggable = enabled);
    const button = document.getElementById('btn-organize-filters');
    button.classList.toggle('active', enabled);
    button.title = enabled ? 'Concluir organizaÃ§Ã£o' : 'Organizar filtros';
    button.setAttribute('aria-label', button.title);
}
document.getElementById('btn-organize-filters').addEventListener('click', (e) => { e.stopPropagation(); enableFilterOrdering(!organizingFilters); });
document.addEventListener('dragstart', (e) => { if (!organizingFilters || !e.target.matches('.filter-orderable')) return; filterDragItem = e.target; e.target.classList.add('filter-dragging'); });
document.addEventListener('dragend', () => { filterDragItem?.classList.remove('filter-dragging'); filterDragItem = null; });
function bindOrderContainer(container, property) {
    container.addEventListener('dragover', (e) => { if (!filterDragItem || filterDragItem.parentElement !== container) return; e.preventDefault(); const siblings=[...container.querySelectorAll(':scope > .filter-orderable:not(.filter-dragging)')]; const before=siblings.find(item => (container.id === 'weekday-filter-menu' || container.id === 'filter-list' ? e.clientY < item.getBoundingClientRect().top + item.offsetHeight/2 : e.clientX < item.getBoundingClientRect().left + item.offsetWidth/2)); container.insertBefore(filterDragItem, before || null); });
    container.addEventListener('drop', (e) => { if (!filterDragItem) return; e.preventDefault(); saveFilterOrder(container, property); });
}
bindOrderContainer(document.getElementById('filter-list'), 'filterOrder');
bindOrderContainer(document.getElementById('weekday-filter-menu'), 'weekdayOrder');

// ===========================
// THEME TOGGLE
// ===========================
document.getElementById('btn-theme').addEventListener('click', toggleTheme);

// ===========================
// TOAST NOTIFICATION
// ===========================
let toastTimeout = null;
function showToast(msg) {
    const toast = document.getElementById('toast-notification');
    const msgEl = document.getElementById('toast-message');
    if (!toast || !msgEl) return;
    msgEl.textContent = msg;
    toast.classList.add('active');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove('active');
    }, 3500);
}

// ===========================
// MICROSOFT TO DO PDF IMPORT
// ===========================
if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

const pdfFileInput = document.getElementById('pdf-file-input');
const btnImportPdf = document.getElementById('btn-import-pdf');
const pdfModalOverlay = document.getElementById('pdf-modal-overlay');
const pdfModalClose = document.getElementById('pdf-modal-close');
const pdfBtnCancel = document.getElementById('pdf-btn-cancel');
const pdfBtnConfirm = document.getElementById('pdf-btn-confirm');
const pdfDropOverlay = document.getElementById('pdf-drop-overlay');

const pdfOptIncludeSubtasks = document.getElementById('pdf-opt-include-subtasks');
const pdfOptApplyDays = document.getElementById('pdf-opt-apply-days');
const btnToggleSelectAll = document.getElementById('btn-toggle-select-all');
const pdfPreviewList = document.getElementById('pdf-preview-list');
const pdfModalFilename = document.getElementById('pdf-modal-filename');

let parsedPdfTasks = []; // Array de { id, text, days: [], subtasks: [{ text, days: [] }] }
let selectedPreviewKeys = new Set();

function extractDayFromText(text) {
    if (!text) return null;
    const lower = text.toLowerCase();
    if (/\b(hoje|meu\s+dia)\b/.test(lower)) return 'hoje';
    if (/\b(amanhã|amanha)\b/.test(lower)) return 'amanha';
    if (/\b(dom|domingo)\b/.test(lower)) return 'domingo';
    if (/\b(seg|segunda(-feira)?)\b/.test(lower)) return 'segunda';
    if (/\b(ter|terça|terca(-feira)?)\b/.test(lower)) return 'terca';
    if (/\b(qua|quarta(-feira)?)\b/.test(lower)) return 'quarta';
    if (/\b(qui|quinta(-feira)?)\b/.test(lower)) return 'quinta';
    if (/\b(sex|sexta(-feira)?)\b/.test(lower)) return 'sexta';
    if (/\b(sáb|sab|sábado|sabado)\b/.test(lower)) return 'sabado';
    return null;
}

async function processPdfFile(file) {
    if (!file || !file.type.includes('pdf') && !file.name.toLowerCase().endsWith('.pdf')) {
        alert('Por favor, selecione um arquivo no formato PDF.');
        return;
    }

    pdfModalFilename.textContent = file.name || 'Tarefas do Microsoft To Do';
    showToast('Lendo PDF do Microsoft To Do...');

    try {
        const arrayBuffer = await file.arrayBuffer();
        if (!window.pdfjsLib) {
            throw new Error('Biblioteca PDF.js nÃ£o carregada');
        }

        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        const pagesLines = [];

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            const page = await pdf.getPage(pageNum);
            const textContent = await page.getTextContent();
            const viewport = page.getViewport({ scale: 1.0 });
            const pageHeight = viewport.height;

            pagesLines.push(...extractToDoPdfPageLines(textContent.items, pageNum, pageHeight));
        }

        parsedPdfTasks = parseToDoLines(pagesLines);

        if (parsedPdfTasks.length === 0) {
            alert('Nenhuma tarefa foi identificada no PDF. Verifique se Ã© uma lista impressa do Microsoft To Do.');
            return;
        }

        openPdfImportModal();
    } catch (err) {
        console.error('Erro ao ler PDF:', err);
        alert('Erro ao processar o arquivo PDF: ' + (err.message || 'Verifique o formato do arquivo.'));
    }
}

function extractToDoPdfPageLines(items, page, pageHeight) {
    // O PDF do To Do codifica os Ã­cones em fontes prÃ³prias. Em vez de
    // depender do caractere do Ã­cone, usamos a indentaÃ§Ã£o do texto.
    const iconFonts = new Set(items
        .filter(item => /[\uE000-\uF8FF]/u.test(item.str || ''))
        .map(item => item.fontName));
    const rows = [];
    const subtaskMarkerYs = [];

    items.forEach(item => {
        if (!item.str || !item.str.trim() || iconFonts.has(item.fontName)) return;
        const size = Math.hypot(item.transform[0], item.transform[1]);
        const x = item.transform[4];
        const y = item.transform[5];
        // Checkboxes sÃ£o sÃ­mbolos curtos na margem esquerda, nÃ£o texto.
        // Os marcadores maiores pertencem Ã s subtarefas; guardamos apenas
        // sua posiÃ§Ã£o para distinguir o inÃ­cio de um texto quebrado.
        if (item.str.trim().length === 1 && x < 100 && size >= 14) {
            if (size >= 16) subtaskMarkerYs.push(y);
            return;
        }
        const existing = rows.find(row => Math.abs(row.y - y) <= 3);
        const entry = { str: item.str, x, y, width: item.width || 0, fontSize: size };
        if (existing) existing.items.push(entry);
        else rows.push({ y, items: [entry] });
    });

    const yearMatch = items.map(item => item.str).join(' ').match(/\b(20\d{2})\b/);
    const year = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
    const subtaskStartRows = new Set();
    subtaskMarkerYs.forEach(markerY => {
        const firstTextRow = rows
            .filter(row => row.y >= markerY && row.y - markerY < 20)
            .sort((a, b) => b.y - a.y)[0];
        if (firstTextRow) subtaskStartRows.add(firstTextRow);
    });
    return rows.sort((a, b) => b.y - a.y).flatMap(row => {
        row.items.sort((a, b) => a.x - b.x);
        let text = '';
        row.items.forEach((item, index) => {
            const previous = row.items[index - 1];
            const gap = previous ? item.x - (previous.x + previous.width) : 0;
            text += index && gap > 2 && !text.endsWith(' ') && !item.str.startsWith(' ') ? ` ${item.str}` : item.str;
        });
        text = text.trim();
        if (!text) return [];
        const isHeader = row.y > pageHeight * 0.88 && (/^tarefas\b/i.test(text) || /\d{1,2}\s+de\s+[a-zç]+\s+de\s+\d{4}/i.test(text));
        const isFooter = row.y < pageHeight * 0.09 || /Impressa com o Microsoft To Do/i.test(text);
        if (isHeader || isFooter) return [];
        const startsSubtask = subtaskStartRows.has(row);
        return [{ text, x: row.items[0].x, y: row.y, page, year, fontSize: row.items[0].fontSize, startsSubtask }];
    });
}

function detectedToDoDays(text, year) {
    const months = { jan: 0, fev: 1, mar: 2, abr: 3, mai: 4, jun: 5, jul: 6, ago: 7, set: 8, out: 9, nov: 10, dez: 11 };
    const match = text.toLowerCase().match(/\b(\d{1,2})\s+de\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*/i);
    if (match) {
        const month = months[match[2].slice(0, 3).toLowerCase()];
        const date = new Date(Date.UTC(year, month, Number(match[1])));
        if (date.getUTCMonth() === month && date.getUTCDate() === Number(match[1])) return [date.toISOString().slice(0, 10)];
    }
    const day = extractDayFromText(text);
    return day ? [day] : [];
}

function parseToDoLines(lines) {
    const tasks = [];
    let currentTask = null;
    let currentSubtask = null;
    let lastContent = null;

    const isContinuation = (kind, line) => lastContent && lastContent.kind === kind &&
        lastContent.page === line.page && lastContent.y - line.y < 19;
    const append = (item, text) => { item.text = `${item.text} ${text}`.replace(/\s+/g, ' ').trim(); };

    for (const line of lines) {
        const text = line.text.trim();
        const isMainText = line.x <= 105 && line.fontSize >= 10;
        const isSubtaskText = line.x > 105 && line.fontSize >= 9.4;

        if (isMainText) {
            if (currentTask && isContinuation('main', line)) {
                append(currentTask, text);
            } else {
                currentTask = { id: genId(), text, completed: false, important: false, days: [], subtasks: [] };
                tasks.push(currentTask);
                currentSubtask = null;
            }
            lastContent = { kind: 'main', page: line.page, y: line.y };
            continue;
        }

        if (isSubtaskText && currentTask) {
            if (currentSubtask && isContinuation('subtask', line) && !line.startsSubtask) {
                append(currentSubtask, text);
            } else {
                currentSubtask = { id: genId(), text, completed: false, days: [] };
                currentTask.subtasks.push(currentSubtask);
            }
            lastContent = { kind: 'subtask', page: line.page, y: line.y };
            continue;
        }

        if (currentTask) {
            detectedToDoDays(text, line.year).forEach(day => {
                if (!currentTask.days.includes(day)) currentTask.days.push(day);
            });
        }
    }
    return tasks;
}

function openPdfImportModal() {
    selectedPreviewKeys.clear();

    // PrÃ©-selecionar todas as tarefas e subtarefas
    parsedPdfTasks.forEach((task, tIdx) => {
        selectedPreviewKeys.add(`main_${tIdx}`);
        task.subtasks.forEach((_, sIdx) => {
            selectedPreviewKeys.add(`sub_${tIdx}_${sIdx}`);
        });
    });

    updatePdfStats();
    renderPdfPreview();
    pdfModalOverlay.classList.add('open');
}

function closePdfImportModal() {
    pdfModalOverlay.classList.remove('open');
    if (pdfFileInput) pdfFileInput.value = '';
}

function updatePdfStats() {
    let totalMain = parsedPdfTasks.length;
    let totalSub = 0;
    let totalWithDays = 0;

    parsedPdfTasks.forEach(t => {
        totalSub += t.subtasks.length;
        if (t.days.length > 0) totalWithDays++;
    });

    document.getElementById('stat-pill-total').textContent = `${totalMain + totalSub} itens encontrados`;
    document.getElementById('stat-pill-main').textContent = `${totalMain} principais`;
    document.getElementById('stat-pill-sub').textContent = `${totalSub} subtarefas`;
    document.getElementById('stat-pill-days').textContent = `${totalWithDays} com data`;
}

function renderPdfPreview() {
    pdfPreviewList.innerHTML = '';
    const includeSubtasks = pdfOptIncludeSubtasks.checked;
    const applyDays = pdfOptApplyDays.checked;


    parsedPdfTasks.forEach((task, tIdx) => {
        const mainKey = `main_${tIdx}`;
        const isMainSelected = selectedPreviewKeys.has(mainKey);

        // Card da tarefa principal
        const mainItem = document.createElement('div');
        mainItem.className = 'pdf-preview-item';

        const mainCheck = document.createElement('input');
        mainCheck.type = 'checkbox';
        mainCheck.checked = isMainSelected;
        mainCheck.addEventListener('change', () => {
            if (mainCheck.checked) selectedPreviewKeys.add(mainKey);
            else selectedPreviewKeys.delete(mainKey);
            updatePreviewSelectedCount();
        });

        const mainText = document.createElement('div');
        mainText.className = 'pdf-preview-text';
        mainText.textContent = task.text;

        mainItem.appendChild(mainCheck);
        mainItem.appendChild(mainText);

        if (applyDays && task.days.length > 0) {
            task.days.forEach(d => {
                const cfg = DAY_CONFIG[d];
                if (cfg) {
                    const badge = document.createElement('span');
                    badge.className = 'pdf-preview-day';
                    badge.style.background = cfg.bg;
                    badge.style.color = cfg.color;
                    badge.textContent = cfg.label;
                    mainItem.appendChild(badge);
                }
            });
        }

        pdfPreviewList.appendChild(mainItem);

        // Subtarefas
        if (includeSubtasks && task.subtasks.length > 0) {
            task.subtasks.forEach((sub, sIdx) => {
                const subKey = `sub_${tIdx}_${sIdx}`;
                const isSubSelected = selectedPreviewKeys.has(subKey);

                const subItem = document.createElement('div');
                subItem.className = 'pdf-preview-item subtask-item';

                const subCheck = document.createElement('input');
                subCheck.type = 'checkbox';
                subCheck.checked = isSubSelected;
                subCheck.addEventListener('change', () => {
                    if (subCheck.checked) selectedPreviewKeys.add(subKey);
                    else selectedPreviewKeys.delete(subKey);
                    updatePreviewSelectedCount();
                });

                let formattedText = sub.text;

                const subText = document.createElement('div');
                subText.className = 'pdf-preview-text';
                subText.textContent = `â†³ ${formattedText}`;

                subItem.appendChild(subCheck);
                subItem.appendChild(subText);

                if (applyDays && sub.days.length > 0) {
                    sub.days.forEach(d => {
                        const cfg = DAY_CONFIG[d];
                        if (cfg) {
                            const badge = document.createElement('span');
                            badge.className = 'pdf-preview-day';
                            badge.style.background = cfg.bg;
                            badge.style.color = cfg.color;
                            badge.textContent = cfg.label;
                            subItem.appendChild(badge);
                        }
                    });
                }

                pdfPreviewList.appendChild(subItem);
            });
        }
    });

    updatePreviewSelectedCount();
}

function updatePreviewSelectedCount() {
    const count = selectedPreviewKeys.size;
    document.getElementById('pdf-preview-count').textContent = `PrÃ©-visualizaÃ§Ã£o (${count} selecionadas):`;
    pdfBtnConfirm.textContent = `Importar (${count}) para o Inbox`;
    btnToggleSelectAll.textContent = count > 0 ? 'Desmarcar todas' : 'Selecionar todas';
}

// Eventos do modal de PDF
btnImportPdf.addEventListener('click', () => {
    pdfFileInput.click();
});

pdfFileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
        processPdfFile(file);
    }
});

pdfModalClose.addEventListener('click', closePdfImportModal);
pdfBtnCancel.addEventListener('click', closePdfImportModal);
pdfModalOverlay.addEventListener('click', (e) => {
    if (e.target === pdfModalOverlay) closePdfImportModal();
});

pdfOptIncludeSubtasks.addEventListener('change', () => {
    renderPdfPreview();
});

pdfOptApplyDays.addEventListener('change', renderPdfPreview);

btnToggleSelectAll.addEventListener('click', () => {
    const shouldSelectAll = selectedPreviewKeys.size === 0;
    selectedPreviewKeys.clear();
    if (shouldSelectAll) {
        parsedPdfTasks.forEach((task, tIdx) => {
            selectedPreviewKeys.add(`main_${tIdx}`);
            if (pdfOptIncludeSubtasks.checked) {
                task.subtasks.forEach((_, sIdx) => {
                    selectedPreviewKeys.add(`sub_${tIdx}_${sIdx}`);
                });
            }
        });
    }
    renderPdfPreview();
});

pdfBtnConfirm.addEventListener('click', () => {
    if (selectedPreviewKeys.size === 0) {
        alert('Selecione pelo menos uma tarefa para importar.');
        return;
    }

    const includeSubtasks = pdfOptIncludeSubtasks.checked;
    const applyDays = pdfOptApplyDays.checked;
    let importedCount = 0;

    parsedPdfTasks.forEach((task, tIdx) => {
        const mainKey = `main_${tIdx}`;
        
        if (selectedPreviewKeys.has(mainKey)) {
            const newTask = createTask(task.text);
            if (applyDays && task.days.length > 0) {
                newTask.days = [...task.days];
                normalizeTaskDates(newTask);
            }
            
            if (includeSubtasks && task.subtasks.length > 0) {
                task.subtasks.forEach((sub, sIdx) => {
                    const subKey = `sub_${tIdx}_${sIdx}`;
                    if (selectedPreviewKeys.has(subKey)) {
                        newTask.subtasks.push({
                            id: genId(),
                            text: normalizeTaskText(sub.text),
                            completed: false
                        });
                    }
                });
            }
            state.inbox.push(newTask);
            importedCount++;
        } else {
            if (includeSubtasks && task.subtasks.length > 0) {
                task.subtasks.forEach((sub, sIdx) => {
                    const subKey = `sub_${tIdx}_${sIdx}`;
                    if (selectedPreviewKeys.has(subKey)) {
                        const newSubtask = createTask(sub.text);
                        if (applyDays && sub.days.length > 0) {
                            newSubtask.days = [...sub.days];
                            normalizeTaskDates(newSubtask);
                        }
                        state.inbox.push(newSubtask);
                        importedCount++;
                    }
                });
            }
        }
    });

    saveState();
    refreshTaskContainerState({ type: 'inbox', blockId: null }, { animateNew: true });
    closePdfImportModal();
    showToast(`âœ“ ${importedCount} tarefas importadas com sucesso para o Inbox!`);
});

// ===========================
// WINDOW DRAG & DROP FOR PDF
// ===========================
let dragCounter = 0;

window.addEventListener('dragenter', (e) => {
    if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
        dragCounter++;
        pdfDropOverlay.classList.add('active');
    }
});

window.addEventListener('dragleave', () => {
    dragCounter--;
    if (dragCounter <= 0) {
        dragCounter = 0;
        pdfDropOverlay.classList.remove('active');
    }
});

window.addEventListener('dragover', (e) => {
    if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
        e.preventDefault();
    }
});

window.addEventListener('drop', (e) => {
    dragCounter = 0;
    pdfDropOverlay.classList.remove('active');

    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (file.type.includes('pdf') || file.name.toLowerCase().endsWith('.pdf')) {
            e.preventDefault();
            processPdfFile(file);
        }
    }
});

// ===========================
// SIDE PANEL (TASK DETAILS)
// ===========================
let currentEditingTask = null;
let sidePanelMode = 'comparison';
let subtaskDragState = null;
const sidePanel = document.getElementById('side-panel');
const sidePanelOverlay = document.getElementById('side-panel-overlay');
const sidePanelModeButton = document.getElementById('side-panel-mode');
const sidePanelRepeatButton = document.getElementById('side-panel-repeat');
const sidePanelRepeatValue = document.getElementById('side-panel-repeat-value');
const subtaskListEl = document.getElementById('subtask-list');
const subtaskInputEl = document.getElementById('subtask-input');
const sidePanelCheck = document.getElementById('side-panel-check');
const sidePanelTitleInput = document.getElementById('side-panel-title-input');
const sidePanelStar = document.getElementById('side-panel-star');
const sidePanelMyDay = document.getElementById('side-panel-myday');
const sidePanelMyDayLabel = document.getElementById('side-panel-myday-label');
const sidePanelReminder = document.getElementById('side-panel-reminder');
const sidePanelReminderLabel = document.getElementById('side-panel-reminder-label');
const sidePanelReminderClear = document.getElementById('side-panel-reminder-clear');
const sidePanelDue = document.getElementById('side-panel-due');
const sidePanelDueLabel = document.getElementById('side-panel-due-label');
const sidePanelDueClear = document.getElementById('side-panel-due-clear');
const sidePanelNote = document.getElementById('side-panel-note');
const sidePanelCreated = document.getElementById('side-panel-created');
const sidePanelDelete = document.getElementById('side-panel-delete');

function setSidePanelMode(mode) {
    sidePanelMode = mode;
    const isFocusMode = mode === 'focus';
    sidePanel.classList.toggle('focus-mode', isFocusMode);
    sidePanelOverlay.classList.toggle('active', isFocusMode);
    sidePanelModeButton.setAttribute('aria-pressed', String(isFocusMode));
    sidePanelModeButton.textContent = isFocusMode ? 'Comparar' : 'Foco';
    sidePanelModeButton.title = isFocusMode ? 'Voltar ao modo comparaÃ§Ã£o' : 'Ativar modo foco';
}

function openSidePanel(task) {
    if (currentEditingTask && currentEditingTask !== task) commitSidePanelEdits();
    currentEditingTask = task;
    refreshSidePanel();
    renderSubtasks();
    sidePanel.classList.add('active');
}

// Atualiza o painel a partir da tarefa (sem recriar as etapas, para não perder uma edição em andamento).
function refreshSidePanel() {
    const task = currentEditingTask;
    if (!task) return;
    if (document.activeElement !== sidePanelTitleInput) {
        sidePanelTitleInput.value = task.text;
        autoResizeTextArea(sidePanelTitleInput);
    }
    sidePanelCheck.setAttribute('aria-pressed', String(Boolean(task.completed)));
    sidePanelCheck.title = task.completed ? 'Marcar como pendente' : 'Marcar como concluída';
    sidePanelCheck.setAttribute('aria-label', sidePanelCheck.title);
    sidePanelTitleInput.classList.toggle('completed', Boolean(task.completed));
    sidePanelStar.setAttribute('aria-pressed', String(Boolean(task.important)));
    sidePanelStar.title = task.important ? 'Remover importância' : 'Marcar como importante';
    sidePanelStar.setAttribute('aria-label', sidePanelStar.title);

    const inMyDay = findTaskLocation(task.id).blockId === MY_DAY_BLOCK_ID;
    sidePanelMyDayLabel.textContent = inMyDay ? 'Adicionado a Meu Dia' : 'Adicionar a Meu Dia';
    sidePanelMyDay.classList.toggle('active', inMyDay);
    sidePanelMyDay.title = inMyDay ? 'Clique para remover de Meu Dia' : '';

    const reminderDate = parseReminder(task.reminder);
    sidePanelReminderLabel.textContent = reminderDate ? `Lembrar em ${formatReminder(reminderDate)}` : 'Lembrar-me';
    sidePanelReminder.classList.toggle('active', Boolean(reminderDate));
    sidePanelReminderClear.hidden = !reminderDate;

    const dueDate = getTaskExactDate(task);
    sidePanelDueLabel.textContent = dueDate ? `Vence em ${formatDisplayDate(dueDate)}` : 'Adicionar data de conclusão';
    sidePanelDue.classList.toggle('active', Boolean(dueDate));
    sidePanelDueClear.hidden = !dueDate;

    refreshSidePanelRecurrence();

    if (document.activeElement !== sidePanelNote) {
        sidePanelNote.value = task.note || '';
        autoResizeTextArea(sidePanelNote);
    }
    const created = task.createdAt ? new Date(task.createdAt) : null;
    sidePanelCreated.textContent = created && !Number.isNaN(created.getTime())
        ? `Criada em ${created.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}`
        : '';
}

function refreshSidePanelRecurrence() {
    if (!sidePanelRepeatValue || !currentEditingTask) return;
    const recurrence = RECURRENCE.normalize(currentEditingTask.recurrence);
    sidePanelRepeatValue.textContent = recurrence ? `Repetir: ${RECURRENCE.getLabel(recurrence)}` : 'Repetir';
    sidePanelRepeatButton.classList.toggle('active', Boolean(recurrence));
}

// Salva título e anotação que ainda estejam sendo digitados.
function commitSidePanelEdits() {
    const task = currentEditingTask;
    if (!task) return;
    let changed = false;
    const title = normalizeTaskText(sidePanelTitleInput.value);
    if (title && title !== task.text) { task.text = title; changed = true; }
    const note = sidePanelNote.value.replace(/\s+$/, '');
    if (note !== (task.note || '')) {
        if (note) task.note = note; else delete task.note;
        changed = true;
    }
    if (changed) {
        saveState();
        refreshTaskCard(task);
    }
}

function closeSidePanel() {
    commitSidePanelEdits();
    closeTaskPickers();
    closeSubtaskMenu();
    sidePanel.classList.remove('active');
    setSidePanelMode('comparison');
    currentEditingTask = null;
}

// "Meu dia" é um bloco: adicionar move a tarefa para lá (com a data de hoje) e lembra de onde veio.
function toggleTaskMyDay(task) {
    const location = findTaskLocation(task.id);
    if (location.type === 'unknown') return;
    const myDayBlock = state.blocks.find(isMyDayBlock);
    if (!myDayBlock) return;
    const sourceCollection = getTaskCollection(location);
    const index = sourceCollection.indexOf(task);
    if (index < 0) return;

    if (location.blockId === MY_DAY_BLOCK_ID) {
        const origin = task.myDayOrigin;
        let targetCollection = origin ? getTaskCollection(origin) : null;
        let fellBack = false;
        if (!targetCollection || targetCollection === myDayBlock.tasks) { targetCollection = state.inbox; fellBack = true; }
        sourceCollection.splice(index, 1);
        targetCollection.unshift(task);
        delete task.myDayOrigin;
        if (targetCollection === state.inbox) markInboxArrival(task);
        saveState();
        refreshTaskContainersState();
        showToast(fellBack ? 'Removida de Meu Dia e enviada para o Inbox.' : 'Removida de Meu Dia.');
    } else {
        task.myDayOrigin = { type: location.type, blockId: location.blockId };
        sourceCollection.splice(index, 1);
        myDayBlock.tasks.unshift(task);
        assignTaskToMyDay(task);
        saveState();
        refreshTaskContainersState();
        showToast('Adicionada a Meu Dia.');
    }
    refreshSidePanel();
}

function setTaskDueDays(task, days) {
    task.days = days;
    if (task.completed && task.recurrence && !task.recurrence.spawnedTaskId) {
        delete task.recurrence.nextDate;
        ensureRecurringTaskSchedule(task);
        scheduleRecurrenceWakeUp();
    }
    saveState();
    refreshTaskCard(task);
}

// ===========================
// LEMBRETES
// ===========================
let reminderTimer = null;

function parseReminder(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function toReminderValue(date) {
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatReminder(date, short = false) {
    const today = new Date();
    const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
    const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (date.toDateString() === today.toDateString()) return `hoje, ${time}`;
    if (date.toDateString() === tomorrow.toDateString()) return `amanhã, ${time}`;
    const day = date.toLocaleDateString('pt-BR', short ? { day: '2-digit', month: '2-digit' } : { weekday: 'short', day: '2-digit', month: 'short' });
    return `${day}, ${time}`;
}

function setTaskReminder(task, date) {
    if (date) {
        task.reminder = toReminderValue(date);
        delete task.reminderNotified;
        requestReminderPermission();
    } else {
        delete task.reminder;
        delete task.reminderNotified;
    }
    saveState();
    refreshTaskCard(task);
    scheduleReminders();
}

function requestReminderPermission() {
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    Notification.requestPermission().catch(() => {});
}

function notifyReminder(task) {
    const message = `Lembrete: ${task.text}`;
    showToast(message);
    if ('Notification' in window && Notification.permission === 'granted') {
        try {
            const notification = new Notification('Foque em Checks', { body: task.text, tag: `reminder-${task.id}` });
            notification.onclick = () => {
                window.focus();
                openSidePanel(task);
                notification.close();
            };
        } catch (error) {
            console.warn('Não foi possível mostrar a notificação:', error);
        }
    }
}

// Agenda o próximo lembrete. Os que venceram com o app fechado avisam assim que ele abre.
function scheduleReminders() {
    window.clearTimeout(reminderTimer);
    reminderTimer = null;
    const now = Date.now();
    let nextTime = null;
    let changed = false;
    getAllTasks().forEach(task => {
        const date = parseReminder(task.reminder);
        if (!date || task.completed || task.reminderNotified === task.reminder) return;
        if (date.getTime() <= now) {
            task.reminderNotified = task.reminder;
            changed = true;
            notifyReminder(task);
        } else if (nextTime === null || date.getTime() < nextTime) {
            nextTime = date.getTime();
        }
    });
    if (changed) saveState();
    if (nextTime !== null) {
        reminderTimer = window.setTimeout(scheduleReminders, Math.min(nextTime - now + 500, 2147483647));
    }
}

function openReminderPicker(task, anchor) {
    closeTaskPickers();
    const picker = document.createElement('div');
    picker.className = 'day-picker open floating-picker reminder-picker';
    picker.setAttribute('role', 'dialog');
    picker.setAttribute('aria-label', 'Escolher lembrete');

    const at = (daysAhead, hour, minute = 0) => {
        const date = new Date();
        date.setDate(date.getDate() + daysAhead);
        date.setHours(hour, minute, 0, 0);
        return date;
    };
    const laterToday = new Date(Date.now() + 3 * 60 * 60 * 1000);
    laterToday.setMinutes(0, 0, 0);
    const nextMonday = (() => {
        const date = at(1, 9);
        while (date.getDay() !== 1) date.setDate(date.getDate() + 1);
        return date;
    })();
    const presets = [];
    if (laterToday.toDateString() === new Date().toDateString()) presets.push(['Mais tarde hoje', laterToday]);
    presets.push(['Amanhã', at(1, 9)], ['Próxima semana', nextMonday]);

    const close = () => {
        picker.remove();
        document.removeEventListener('click', closeHandler, true);
        document.removeEventListener('keydown', escapeHandler, true);
    };
    picker.closePicker = close;

    presets.forEach(([label, date]) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'day-picker-item';
        item.innerHTML = `${BELL_ICON}<span></span><small></small>`;
        item.children[1].textContent = label;
        item.children[2].textContent = formatReminder(date);
        item.addEventListener('click', () => {
            close();
            setTaskReminder(task, date);
        });
        picker.appendChild(item);
    });

    const custom = document.createElement('input');
    custom.type = 'datetime-local';
    custom.className = 'day-picker-date-input';
    custom.setAttribute('aria-label', 'Escolher data e hora');
    custom.value = task.reminder || toReminderValue(at(1, 9));
    picker.appendChild(custom);

    const actions = document.createElement('div');
    actions.className = 'day-picker-actions';
    const cancelButton = document.createElement('button');
    cancelButton.type = 'button';
    cancelButton.className = 'day-picker-action';
    cancelButton.textContent = 'Cancelar';
    cancelButton.addEventListener('click', close);
    const confirmButton = document.createElement('button');
    confirmButton.type = 'button';
    confirmButton.className = 'day-picker-action confirm';
    confirmButton.textContent = 'Salvar';
    confirmButton.addEventListener('click', () => {
        const date = parseReminder(custom.value);
        if (!date) { custom.focus(); return; }
        close();
        setTaskReminder(task, date);
    });
    actions.append(cancelButton, confirmButton);
    picker.appendChild(actions);

    const hint = document.createElement('div');
    hint.className = 'reminder-hint';
    hint.textContent = 'O lembrete toca enquanto o app estiver aberto em alguma aba.';
    picker.appendChild(hint);

    document.body.appendChild(picker);
    const anchorRect = anchor.getBoundingClientRect();
    const pickerRect = picker.getBoundingClientRect();
    let top = anchorRect.bottom + 4;
    if (top + pickerRect.height > window.innerHeight - 8) top = Math.max(8, anchorRect.top - pickerRect.height - 4);
    picker.style.top = `${top}px`;
    picker.style.left = `${Math.min(window.innerWidth - pickerRect.width - 8, Math.max(8, anchorRect.right - pickerRect.width))}px`;

    const closeHandler = event => { if (!picker.contains(event.target) && !anchor.contains(event.target)) close(); };
    const escapeHandler = event => { if (event.key === 'Escape') { event.preventDefault(); close(); } };
    picker.addEventListener('click', event => event.stopPropagation());
    window.setTimeout(() => {
        document.addEventListener('click', closeHandler, true);
        document.addEventListener('keydown', escapeHandler, true);
    }, 10);
}

function deleteSubtaskFromTask(task, subtaskIndex) {
    const subtask = task?.subtasks?.[subtaskIndex];
    if (!subtask) return;
    const location = findTaskLocation(task.id);
    addDeletedItem('subtask', subtask, {
        parentTaskId: task.id,
        parentTitle: task.text,
        type: location.type,
        blockId: location.blockId,
        index: subtaskIndex,
    });
    task.subtasks.splice(subtaskIndex, 1);
    saveState();
    renderDeletedItems();
    renderSubtasks();
    refreshTaskCard(task);
}

document.getElementById('side-panel-close').addEventListener('click', closeSidePanel);
sidePanelModeButton.addEventListener('click', () => {
    setSidePanelMode(sidePanelMode === 'focus' ? 'comparison' : 'focus');
});
sidePanelRepeatButton.addEventListener('click', event => {
    event.stopPropagation();
    if (currentEditingTask) toggleRepeatPicker(currentEditingTask, sidePanelRepeatButton, { sidePanel: true });
});
sidePanelOverlay.addEventListener('click', (e) => e.preventDefault());

sidePanelCheck.addEventListener('click', () => {
    const task = currentEditingTask;
    if (!task) return;
    const location = findTaskLocation(task.id);
    setTaskCompleted(task, !task.completed);
    saveState();
    refreshTaskContainerState(location);
    refreshSidePanel();
});

sidePanelStar.addEventListener('click', () => {
    const task = currentEditingTask;
    if (!task) return;
    task.important = !task.important;
    saveState();
    refreshTaskCard(task);
});

sidePanelTitleInput.addEventListener('input', () => autoResizeTextArea(sidePanelTitleInput));
sidePanelTitleInput.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sidePanelTitleInput.blur();
    }
    if (event.key === 'Escape' && currentEditingTask) {
        event.preventDefault();
        sidePanelTitleInput.value = currentEditingTask.text;
        sidePanelTitleInput.blur();
    }
});
sidePanelTitleInput.addEventListener('blur', () => {
    if (!currentEditingTask) return;
    if (!normalizeTaskText(sidePanelTitleInput.value)) sidePanelTitleInput.value = currentEditingTask.text;
    commitSidePanelEdits();
    refreshSidePanel();
});

sidePanelMyDay.addEventListener('click', () => {
    if (currentEditingTask) toggleTaskMyDay(currentEditingTask);
});

sidePanelReminder.addEventListener('click', event => {
    event.stopPropagation();
    if (currentEditingTask) openReminderPicker(currentEditingTask, sidePanelReminder);
});
sidePanelReminderClear.addEventListener('click', () => {
    if (currentEditingTask) setTaskReminder(currentEditingTask, null);
});

sidePanelDue.addEventListener('click', event => {
    event.stopPropagation();
    const task = currentEditingTask;
    if (!task) return;
    toggleDayPicker(task, null, { anchor: sidePanelDue, onSave: days => setTaskDueDays(task, days) });
});
sidePanelDueClear.addEventListener('click', () => {
    if (currentEditingTask) setTaskDueDays(currentEditingTask, []);
});

let noteSaveTimer = null;
sidePanelNote.addEventListener('input', () => {
    autoResizeTextArea(sidePanelNote);
    window.clearTimeout(noteSaveTimer);
    noteSaveTimer = window.setTimeout(commitSidePanelEdits, 600);
});
sidePanelNote.addEventListener('blur', () => {
    window.clearTimeout(noteSaveTimer);
    commitSidePanelEdits();
});

sidePanelDelete.addEventListener('click', async () => {
    const task = currentEditingTask;
    if (!task) return;
    commitSidePanelEdits();
    await deleteTask(task.id);
    if (!getTaskById(task.id)) closeSidePanel();
});

const KEBAB_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"></circle><circle cx="12" cy="12" r="1.8"></circle><circle cx="12" cy="19" r="1.8"></circle></svg>';
const STAR_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.1 8.3 22 9.3 17 14.2 18.2 21.1 12 17.8 5.8 21.1 7 14.2 2 9.3 8.9 8.3 12 2"></polygon></svg>';

function refreshAfterSubtaskChange() {
    saveState();
    renderSubtasks();
    refreshTaskCard(currentEditingTask);
}

function startEditSubtask(subtask, textEl) {
    const input = document.createElement('textarea');
    input.className = 'task-text-input';
    input.setAttribute('aria-label', 'Editar etapa');
    input.value = subtask.text;
    input.rows = 1;
    const adjustHeight = () => autoResizeTextArea(input);
    input.addEventListener('input', adjustHeight);
    textEl.replaceWith(input);
    input.focus();
    input.setSelectionRange(0, input.value.length);
    adjustHeight();

    const finish = () => {
        const val = normalizeTaskText(input.value);
        if (val && val !== subtask.text) subtask.text = val;
        refreshAfterSubtaskChange();
    };
    input.addEventListener('blur', finish, { once: true });
    input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); input.blur(); }
        if (ev.key === 'Escape') { ev.preventDefault(); input.value = subtask.text; input.blur(); }
    });
}

function promoteSubtask(task, subtaskId) {
    const index = (task.subtasks || []).findIndex(item => item.id === subtaskId);
    if (index < 0) return;
    const [subtask] = task.subtasks.splice(index, 1);
    const newTask = createTask(subtask.text);
    newTask.completed = Boolean(subtask.completed);
    if (newTask.completed) newTask.completedAt = new Date().toISOString();
    newTask.important = subtask.important === true;
    if (TASK_COLORS.includes(subtask.color)) newTask.color = subtask.color;
    if (Array.isArray(subtask.days)) newTask.days = [...subtask.days];
    markInboxArrival(newTask);
    state.inbox.unshift(newTask);
    refreshAfterSubtaskChange();
    refreshTaskContainerState({ type: 'inbox', blockId: null }, { animateNew: true });
    showToast('Etapa promovida a tarefa no Inbox.');
}

function closeSubtaskMenu() {
    document.querySelectorAll('.subtask-menu').forEach(menu => menu.closePicker?.());
}

// ===========================
// MENU DE CONTEXTO (clique direito)
// ===========================
const svgIcon = paths => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const MENU_ICONS = {
    sun: svgIcon('<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>'),
    check: svgIcon('<circle cx="12" cy="12" r="9"></circle><polyline points="8 12 11 15 16 9"></polyline>'),
    calendarToday: svgIcon('<rect x="3" y="4" width="18" height="17" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><rect x="10" y="12" width="4" height="4" rx="0.5"></rect>'),
    calendarTomorrow: svgIcon('<rect x="3" y="4" width="18" height="17" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><path d="M9 14h6M13 12l2 2-2 2"></path>'),
    calendarPick: svgIcon('<rect x="3" y="4" width="18" height="17" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line><path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01"></path>'),
    calendarRemove: svgIcon('<rect x="3" y="4" width="18" height="17" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><path d="M10 12l4 4M14 12l-4 4"></path>'),
    repeat: svgIcon('<polyline points="17 1 21 5 17 9"></polyline><path d="M3 11V9a4 4 0 0 1 4-4h14"></path><polyline points="7 23 3 19 7 15"></polyline><path d="M21 13v2a4 4 0 0 1-4 4H3"></path>'),
    details: svgIcon('<line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>'),
    move: svgIcon('<path d="M4 4v6a2 2 0 0 0 2 2h12"></path><polyline points="14 8 18 12 14 16"></polyline><line x1="4" y1="20" x2="20" y2="20"></line>'),
    inbox: svgIcon('<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path>'),
    block: svgIcon('<rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line>'),
    chevronRight: svgIcon('<polyline points="9 6 15 12 9 18"></polyline>'),
    chevronLeft: svgIcon('<polyline points="15 6 9 12 15 18"></polyline>'),
    trash: svgIcon('<path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 15H6L5 6"></path>'),
};

// Âncora "virtual" no ponto do clique, para os seletores abrirem onde o mouse está.
function createPointAnchor(x, y) {
    return {
        isPointAnchor: true,
        getBoundingClientRect: () => new DOMRect(x, y, 0, 0),
        contains: () => false,
        focus: () => {},
    };
}

// Tecla de menu / Shift+F10 disparam o evento sem coordenadas: usa o canto do elemento.
function getContextMenuPoint(event, element) {
    if (event.clientX || event.clientY) return { x: event.clientX, y: event.clientY };
    const rect = element.getBoundingClientRect();
    return { x: rect.left + 24, y: rect.top + rect.height / 2 };
}

function positionMenuAtPoint(menu, x, y) {
    const rect = menu.getBoundingClientRect();
    const padding = 8;
    let left = x;
    let top = y;
    if (left + rect.width > window.innerWidth - padding) left = Math.max(padding, x - rect.width);
    if (top + rect.height > window.innerHeight - padding) top = Math.max(padding, window.innerHeight - rect.height - padding);
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
}

function closeTaskContextMenu() {
    document.querySelectorAll('.task-context-menu').forEach(menu => menu.closePicker?.());
}

function afterTaskMenuChange(task) {
    saveState();
    refreshTaskCard(task);
}

function setTaskDueQuick(task, key) {
    setTaskDueDays(task, [key, getDateForKey(key)]);
    showToast(key === 'hoje' ? 'Data de conclusão: hoje.' : 'Data de conclusão: amanhã.');
}

function getLocationLabel(location) {
    if (location.type === 'inbox') return 'Inbox';
    return state.blocks.find(block => block.id === location.blockId)?.title || 'Bloco';
}

function moveTaskToLocation(task, target) {
    const location = findTaskLocation(task.id);
    const source = getTaskCollection(location);
    const destination = getTaskCollection(target);
    if (!source || !destination || source === destination) return;
    // Meu Dia tem regras próprias (data de hoje e bloco de origem).
    if (target.blockId === MY_DAY_BLOCK_ID) {
        toggleTaskMyDay(task);
        return;
    }
    const index = source.indexOf(task);
    if (index < 0) return;
    source.splice(index, 1);
    destination.unshift(task);
    delete task.myDayOrigin;
    if (target.type === 'inbox') markInboxArrival(task); else delete task.inboxNew;
    saveState();
    refreshTaskContainersState();
    if (currentEditingTask === task) refreshSidePanel();

    const block = target.type === 'block' ? state.blocks.find(item => item.id === target.blockId) : null;
    const notVisible = block && (!isBlockShown(block) || isBlockHidden(block));
    showToast(`Tarefa movida para “${getLocationLabel(target)}”.${notVisible ? ' O bloco está em outra pasta ou minimizado.' : ''}`);
}

function openTaskContextMenu(task, x, y) {
    closeTaskContextMenu();
    closeSubtaskMenu();
    closeFolderMoveMenu();
    closeTaskPickers();

    const point = createPointAnchor(x, y);
    const menu = document.createElement('div');
    menu.className = 'folder-move-menu task-context-menu';
    menu.dataset.taskId = task.id;
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', `Opções da tarefa ${task.text}`);

    const close = () => {
        menu.remove();
        document.removeEventListener('pointerdown', outsideHandler, true);
        document.removeEventListener('keydown', escapeHandler, true);
        window.removeEventListener('resize', close);
        window.removeEventListener('scroll', scrollHandler, true);
        window.removeEventListener('blur', close);
    };
    menu.closePicker = () => { close(); return true; };

    const addItem = (iconHtml, label, onClick, opts = {}) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = `folder-move-item${opts.danger ? ' danger' : ''}${opts.active ? ' active' : ''}`;
        item.setAttribute('role', 'menuitem');
        item.innerHTML = iconHtml;
        const span = document.createElement('span');
        span.textContent = label;
        item.appendChild(span);
        if (opts.hint) {
            const hint = document.createElement('small');
            hint.className = 'menu-item-hint';
            hint.textContent = opts.hint;
            item.appendChild(hint);
        }
        if (opts.submenu) {
            item.setAttribute('aria-haspopup', 'menu');
            item.insertAdjacentHTML('beforeend', `<span class="menu-item-chevron">${MENU_ICONS.chevronRight}</span>`);
        }
        item.addEventListener('click', () => {
            if (!opts.keepOpen) close();
            onClick();
        });
        menu.appendChild(item);
        return item;
    };
    const addSeparator = () => {
        const separator = document.createElement('div');
        separator.className = 'menu-separator';
        separator.setAttribute('role', 'separator');
        menu.appendChild(separator);
    };

    const renderMain = () => {
        menu.replaceChildren();
        const location = findTaskLocation(task.id);
        const inMyDay = location.blockId === MY_DAY_BLOCK_ID;

        if (state.blocks.some(isMyDayBlock)) {
            addItem(MENU_ICONS.sun, inMyDay ? 'Remover de Meu Dia' : 'Adicionar a Meu Dia', () => toggleTaskMyDay(task));
        }
        addItem(STAR_ICON, task.important ? 'Remover importância' : 'Marcar como importante', () => {
            task.important = !task.important;
            afterTaskMenuChange(task);
        }, { active: task.important });
        addItem(MENU_ICONS.check, task.completed ? 'Marcar como não concluída' : 'Marcar como concluída', () => {
            setTaskCompleted(task, !task.completed);
            saveState();
            refreshTaskContainerState(location);
            if (currentEditingTask === task) refreshSidePanel();
        });

        addSeparator();
        addItem(MENU_ICONS.calendarToday, 'Concluir hoje', () => setTaskDueQuick(task, 'hoje'));
        addItem(MENU_ICONS.calendarTomorrow, 'Concluir amanhã', () => setTaskDueQuick(task, 'amanha'));
        const dueDate = getTaskExactDate(task);
        addItem(MENU_ICONS.calendarPick, 'Escolher uma data', () => {
            toggleDayPicker(task, null, { anchor: point, onSave: days => setTaskDueDays(task, days) });
        }, { hint: dueDate ? formatDisplayDate(dueDate) : '' });
        if ((task.days || []).length > 0) {
            addItem(MENU_ICONS.calendarRemove, 'Remover data', () => setTaskDueDays(task, []));
        }
        const reminderDate = parseReminder(task.reminder);
        addItem(BELL_ICON, reminderDate ? 'Alterar lembrete' : 'Lembrar-me', () => openReminderPicker(task, point), {
            hint: reminderDate ? formatReminder(reminderDate, true) : '',
        });
        if (reminderDate) {
            addItem(BELL_ICON, 'Remover lembrete', () => setTaskReminder(task, null));
        }
        const recurrence = RECURRENCE.normalize(task.recurrence);
        addItem(MENU_ICONS.repeat, 'Repetir', () => toggleRepeatPicker(task, point), {
            hint: recurrence ? RECURRENCE.getLabel(recurrence) : '',
            active: Boolean(recurrence),
        });

        addSeparator();
        const colorRow = document.createElement('div');
        colorRow.className = 'subtask-menu-colors';
        colorRow.setAttribute('aria-label', 'Cor da tarefa');
        [...TASK_COLORS, null].forEach(color => {
            const swatch = document.createElement('button');
            swatch.type = 'button';
            swatch.className = 'task-color-swatch' + (color ? '' : ' none');
            const isActive = color ? task.color === color : !TASK_COLORS.includes(task.color);
            swatch.setAttribute('aria-pressed', String(isActive));
            swatch.title = color ? 'Usar esta cor' : 'Sem cor';
            swatch.setAttribute('aria-label', swatch.title);
            if (color) swatch.style.setProperty('--swatch-color', `var(--block-${color})`);
            swatch.addEventListener('click', () => {
                close();
                setTaskColor(task, color);
            });
            colorRow.appendChild(swatch);
        });
        menu.appendChild(colorRow);

        addItem(task.locked ? LOCK_ICON_CLOSED : LOCK_ICON_OPEN, task.locked ? 'Destravar posição' : 'Travar posição', () => {
            if (task.locked === true) delete task.locked; else task.locked = true;
            afterTaskMenuChange(task);
        }, { active: task.locked === true });
        addItem(PENCIL_ICON, 'Editar texto', () => {
            const card = document.querySelector(`.task-card[data-task-id="${task.id}"]`);
            const textEl = card?.querySelector('.task-text');
            if (textEl) startEditTask(task, textEl, card);
        });
        const subtaskCount = (task.subtasks || []).length;
        addItem(MENU_ICONS.details, 'Abrir etapas e detalhes', () => openSidePanel(task), {
            hint: subtaskCount ? `${(task.subtasks || []).filter(s => s.completed).length}/${subtaskCount}` : '',
        });
        addItem(MENU_ICONS.move, 'Mover tarefa para...', renderMove, { submenu: true, keepOpen: true });

        addSeparator();
        addItem(MENU_ICONS.trash, 'Excluir tarefa', async () => {
            await deleteTask(task.id);
            if (currentEditingTask === task && !getTaskById(task.id)) closeSidePanel();
        }, { danger: true });
    };

    const renderMove = () => {
        menu.replaceChildren();
        addItem(MENU_ICONS.chevronLeft, 'Voltar', renderMain, { keepOpen: true });
        const title = document.createElement('div');
        title.className = 'folder-move-title';
        title.textContent = 'Mover tarefa para';
        menu.appendChild(title);

        const location = findTaskLocation(task.id);
        const multipleFolders = Array.isArray(state.folders) && state.folders.length > 1;
        if (location.type !== 'inbox') {
            addItem(MENU_ICONS.inbox, 'Inbox', () => moveTaskToLocation(task, { type: 'inbox', blockId: null }));
        }
        state.blocks.forEach(block => {
            if (location.type === 'block' && location.blockId === block.id) return;
            const folderName = multipleFolders && block.folderId ? getFolderById(block.folderId)?.name : '';
            addItem(isMyDayBlock(block) ? MENU_ICONS.sun : MENU_ICONS.block, block.title || 'Bloco sem nome', () => {
                moveTaskToLocation(task, { type: 'block', blockId: block.id });
            }, { hint: folderName || '' });
        });
        positionMenuAtPoint(menu, x, y);
        menu.querySelector('.folder-move-item')?.focus({ preventScroll: true });
    };

    renderMain();
    document.body.appendChild(menu);
    positionMenuAtPoint(menu, x, y);

    const outsideHandler = event => { if (!menu.contains(event.target)) close(); };
    const scrollHandler = event => { if (!menu.contains(event.target)) close(); };
    const escapeHandler = event => {
        if (event.key === 'Escape') { event.preventDefault(); close(); return; }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            const items = [...menu.querySelectorAll('.folder-move-item')];
            if (!items.length) return;
            event.preventDefault();
            const current = items.indexOf(document.activeElement);
            const step = event.key === 'ArrowDown' ? 1 : -1;
            items[(current + step + items.length) % items.length].focus();
        }
    };
    window.setTimeout(() => {
        document.addEventListener('pointerdown', outsideHandler, true);
        document.addEventListener('keydown', escapeHandler, true);
        window.addEventListener('resize', close);
        window.addEventListener('scroll', scrollHandler, true);
        window.addEventListener('blur', close);
    }, 10);
    menu.querySelector('.folder-move-item')?.focus({ preventScroll: true });
}

// Clique direito fora de um menu aberto fecha o menu de etapa (o de tarefa fecha no pointerdown).
document.addEventListener('contextmenu', event => {
    document.querySelectorAll('.subtask-menu').forEach(menu => {
        if (!menu.contains(event.target)) menu.closePicker?.();
    });
}, true);

// Menu ⋮ (ou clique direito) de cada etapa, no modelo do Microsoft To Do.
function toggleSubtaskMenu(task, subtask, anchor, options = {}) {
    const openMenu = document.querySelector('.subtask-menu');
    const wasOpen = openMenu?.dataset.subtaskId === subtask.id;
    closeSubtaskMenu();
    closeTaskContextMenu();
    closeTaskPickers();
    if (wasOpen && !options.forceOpen) return;

    const menu = document.createElement('div');
    menu.className = 'folder-move-menu subtask-menu';
    menu.dataset.subtaskId = subtask.id;
    menu.setAttribute('role', 'menu');

    const close = () => {
        menu.remove();
        document.removeEventListener('click', closeHandler, true);
        document.removeEventListener('keydown', escapeHandler, true);
    };
    menu.closePicker = close;

    const addItem = (iconHtml, label, onClick, className = '') => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = `folder-move-item ${className}`.trim();
        item.setAttribute('role', 'menuitem');
        item.innerHTML = iconHtml;
        const span = document.createElement('span');
        span.textContent = label;
        item.appendChild(span);
        item.addEventListener('click', () => { close(); onClick(); });
        menu.appendChild(item);
    };

    const checkIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><polyline points="8 12 11 15 16 9"></polyline></svg>';
    addItem(checkIcon, subtask.completed ? 'Marcar como não concluída' : 'Marcar como concluída', () => {
        subtask.completed = !subtask.completed;
        refreshAfterSubtaskChange();
    });
    addItem(STAR_ICON, subtask.important ? 'Remover importância' : 'Marcar como importante', () => {
        if (subtask.important) delete subtask.important; else subtask.important = true;
        refreshAfterSubtaskChange();
    });
    addItem(PENCIL_ICON, 'Editar texto', () => {
        const textEl = subtaskListEl.querySelector(`.subtask-item[data-subtask-id="${subtask.id}"] .subtask-text`);
        if (textEl) startEditSubtask(subtask, textEl);
    });
    const calendarIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>';
    const subtaskDate = (subtask.days || []).find(day => RECURRENCE.parseLocalDate(day));
    addItem(MENU_ICONS.calendarToday, 'Concluir hoje', () => {
        subtask.days = ['hoje', getDateForKey('hoje')];
        refreshAfterSubtaskChange();
    }, 'menu-separated');
    addItem(MENU_ICONS.calendarTomorrow, 'Concluir amanhã', () => {
        subtask.days = ['amanha', getDateForKey('amanha')];
        refreshAfterSubtaskChange();
    });
    addItem(calendarIcon, subtaskDate ? 'Alterar data' : 'Escolher uma data', () => {
        toggleDayPicker(task, null, {
            anchor,
            target: subtask,
            onSave: days => {
                if (days.length) subtask.days = days; else delete subtask.days;
                refreshAfterSubtaskChange();
            },
        });
    });
    if (subtaskDate) {
        addItem(calendarIcon, 'Remover data', () => {
            delete subtask.days;
            refreshAfterSubtaskChange();
        });
    }

    // Cores (mesma paleta das tarefas)
    const colorRow = document.createElement('div');
    colorRow.className = 'subtask-menu-colors';
    colorRow.setAttribute('aria-label', 'Cor da etapa');
    [...TASK_COLORS, null].forEach(color => {
        const swatch = document.createElement('button');
        swatch.type = 'button';
        swatch.className = 'task-color-swatch' + (color ? '' : ' none');
        const isActive = color ? subtask.color === color : !TASK_COLORS.includes(subtask.color);
        swatch.setAttribute('aria-pressed', String(isActive));
        swatch.title = color ? 'Usar esta cor' : 'Sem cor';
        swatch.setAttribute('aria-label', swatch.title);
        if (color) swatch.style.setProperty('--swatch-color', `var(--block-${color})`);
        swatch.addEventListener('click', () => {
            close();
            if (color) subtask.color = color; else delete subtask.color;
            refreshAfterSubtaskChange();
        });
        colorRow.appendChild(swatch);
    });
    menu.appendChild(colorRow);

    const promoteIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>';
    addItem(promoteIcon, 'Promover a tarefa', () => promoteSubtask(task, subtask.id), 'menu-separated');
    const trashIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"></path><path d="M8 6V4h8v2"></path><path d="M19 6l-1 15H6L5 6"></path></svg>';
    addItem(trashIcon, 'Excluir etapa', () => {
        const index = task.subtasks.findIndex(item => item.id === subtask.id);
        if (index >= 0) deleteSubtaskFromTask(task, index);
    }, 'danger');

    document.body.appendChild(menu);
    if (anchor.isPointAnchor) {
        const rect = anchor.getBoundingClientRect();
        positionMenuAtPoint(menu, rect.left, rect.top);
    } else {
        const anchorRect = anchor.getBoundingClientRect();
        const menuRect = menu.getBoundingClientRect();
        let top = anchorRect.bottom + 4;
        if (top + menuRect.height > window.innerHeight - 8) top = Math.max(8, anchorRect.top - menuRect.height - 4);
        menu.style.top = `${top}px`;
        menu.style.left = `${Math.min(window.innerWidth - menuRect.width - 8, Math.max(8, anchorRect.right - menuRect.width))}px`;
    }

    const closeHandler = event => { if (!menu.contains(event.target) && !anchor.contains(event.target)) close(); };
    const escapeHandler = event => {
        if (event.key === 'Escape') { event.preventDefault(); close(); anchor.focus(); }
    };
    menu.addEventListener('click', event => event.stopPropagation());
    window.setTimeout(() => {
        document.addEventListener('click', closeHandler, true);
        document.addEventListener('keydown', escapeHandler, true);
    }, 10);
    menu.querySelector('.folder-move-item')?.focus({ preventScroll: true });
}

function renderSubtasks() {
    if (!currentEditingTask) return;
    const task = currentEditingTask;
    subtaskListEl.innerHTML = '';
    const subtasks = task.subtasks || [];

    subtasks.forEach((subtask) => {
        const item = document.createElement('div');
        item.className = 'subtask-item' + (subtask.completed ? ' completed' : '');
        item.dataset.subtaskId = subtask.id;
        if (TASK_COLORS.includes(subtask.color)) {
            item.classList.add('has-task-color');
            item.style.setProperty('--task-color', `var(--block-${subtask.color})`);
        }

        const dragHandle = document.createElement('span');
        dragHandle.className = 'subtask-drag-handle';
        dragHandle.setAttribute('draggable', 'true');
        dragHandle.title = 'Arrastar para reordenar';
        dragHandle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="9" cy="6" r="1"></circle><circle cx="15" cy="6" r="1"></circle><circle cx="9" cy="12" r="1"></circle><circle cx="15" cy="12" r="1"></circle><circle cx="9" cy="18" r="1"></circle><circle cx="15" cy="18" r="1"></circle></svg>';
        dragHandle.addEventListener('dragstart', (e) => {
            subtaskDragState = { subtaskId: subtask.id, taskId: task.id };
            item.classList.add('subtask-dragging');
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', subtask.id);
        });
        dragHandle.addEventListener('dragend', () => {
            item.classList.remove('subtask-dragging');
            subtaskDragState = null;
        });

        const checkbox = document.createElement('button');
        checkbox.type = 'button';
        checkbox.className = 'subtask-checkbox' + (subtask.completed ? ' completed' : '');
        checkbox.setAttribute('aria-label', subtask.completed ? 'Marcar etapa como não concluída' : 'Marcar etapa como concluída');
        checkbox.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
        checkbox.addEventListener('click', () => {
            subtask.completed = !subtask.completed;
            refreshAfterSubtaskChange();
        });

        const body = document.createElement('div');
        body.className = 'subtask-body';
        const textEl = document.createElement('div');
        textEl.className = 'subtask-text';
        textEl.textContent = subtask.text;
        textEl.title = 'Clique para editar';
        textEl.addEventListener('click', (e) => {
            e.stopPropagation();
            startEditSubtask(subtask, textEl);
        });
        body.appendChild(textEl);

        const subtaskDate = (subtask.days || []).find(day => RECURRENCE.parseLocalDate(day));
        if (subtaskDate) {
            const meta = document.createElement('div');
            meta.className = 'subtask-meta';
            const isOverdue = !subtask.completed && subtaskDate < RECURRENCE.today();
            meta.classList.toggle('overdue', isOverdue);
            meta.textContent = formatDisplayDate(subtaskDate);
            body.appendChild(meta);
        }

        const starBtn = document.createElement('button');
        starBtn.type = 'button';
        starBtn.className = 'subtask-star';
        starBtn.setAttribute('aria-pressed', String(subtask.important === true));
        starBtn.title = subtask.important ? 'Remover importância' : 'Marcar como importante';
        starBtn.setAttribute('aria-label', starBtn.title);
        starBtn.innerHTML = STAR_ICON;
        starBtn.addEventListener('click', () => {
            if (subtask.important) delete subtask.important; else subtask.important = true;
            refreshAfterSubtaskChange();
        });

        const menuBtn = document.createElement('button');
        menuBtn.type = 'button';
        menuBtn.className = 'subtask-menu-btn';
        menuBtn.title = 'Mais opções';
        menuBtn.setAttribute('aria-label', `Mais opções da etapa ${subtask.text}`);
        menuBtn.setAttribute('aria-haspopup', 'menu');
        menuBtn.innerHTML = KEBAB_ICON;
        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleSubtaskMenu(task, subtask, menuBtn);
        });

        item.append(dragHandle, checkbox, body, starBtn, menuBtn);
        item.addEventListener('contextmenu', (e) => {
            if (e.target.closest('input, textarea')) return;
            e.preventDefault();
            e.stopPropagation();
            const point = getContextMenuPoint(e, item);
            toggleSubtaskMenu(task, subtask, createPointAnchor(point.x, point.y), { forceOpen: true });
        });
        subtaskListEl.appendChild(item);
    });
}

function getSubtaskDragAfterElement(container, y) {
    return [...container.querySelectorAll('.subtask-item:not(.subtask-dragging)')].reduce((closest, item) => {
        const box = item.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        return offset < 0 && offset > closest.offset ? { offset, element: item } : closest;
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

subtaskListEl.addEventListener('dragover', (e) => {
    if (!subtaskDragState || subtaskDragState.taskId !== currentEditingTask?.id) return;
    e.preventDefault();
    const draggingItem = subtaskListEl.querySelector('.subtask-dragging');
    const afterElement = getSubtaskDragAfterElement(subtaskListEl, e.clientY);
    if (draggingItem && afterElement !== draggingItem) {
        subtaskListEl.insertBefore(draggingItem, afterElement || null);
    }
});

subtaskListEl.addEventListener('drop', (e) => {
    if (!subtaskDragState || subtaskDragState.taskId !== currentEditingTask?.id) return;
    e.preventDefault();
    const subtasksById = new Map(currentEditingTask.subtasks.map(subtask => [subtask.id, subtask]));
    const reorderedSubtasks = [...subtaskListEl.querySelectorAll('.subtask-item')]
        .map(item => subtasksById.get(item.dataset.subtaskId))
        .filter(Boolean);
    const orderChanged = reorderedSubtasks.some((subtask, index) => subtask.id !== currentEditingTask.subtasks[index]?.id);
    if (orderChanged) {
        currentEditingTask.subtasks = reorderedSubtasks;
        saveState();
    }
});

subtaskInputEl.addEventListener('input', () => autoResizeTextArea(subtaskInputEl));
subtaskInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && currentEditingTask) {
        e.preventDefault();
        const val = normalizeTaskText(subtaskInputEl.value);
        if (val) {
            if (!currentEditingTask.subtasks) currentEditingTask.subtasks = [];
            currentEditingTask.subtasks.push({
                id: genId(),
                text: val,
                completed: false
            });
            saveState();
            renderSubtasks();
            refreshTaskCard(currentEditingTask);
            subtaskInputEl.value = '';
            autoResizeTextArea(subtaskInputEl);
        }
    }
});

// ===========================
// SINCRONIZAÇÃO COM OUTROS DISPOSITIVOS
// ===========================
// Ajustes que todo estado carregado precisa (Meu Dia, pastas, normalizações, repetições do dia).
function prepareLoadedState() {
    const myDayEnsured = ensureMyDayBlock();
    const foldersEnsured = ensureFolders();
    const hiddenBlocksNormalized = normalizeHiddenBlockIds(state);
    const normalizedTasks = normalizeOrganizerTasks();
    const activatedRecurrences = materializeDueRecurrences();
    return Boolean(myDayEnsured || foldersEnsured || hiddenBlocksNormalized || normalizedTasks || activatedRecurrences > 0);
}

function rerenderAll() {
    renderFolderBar();
    restoreCollapsedCompletedSections(state);
    applyFilterOrders();
    renderInitialView();
    applyBlockVisibility();
    renderHiddenBlocksControl();
    renderDeletedItems();
    refreshTaskVisibility();
    scheduleReminders();
    scheduleRecurrenceWakeUp();
}

function isUserTypingInApp() {
    const active = document.activeElement;
    return Boolean(active && active.matches('textarea, input:not(#search-input)') && !active.closest('.modal-overlay'));
}

let cloudReloadInFlight = null;

// Carrega a versão da nuvem se outro dispositivo gravou depois. Com conflict: true (a nuvem
// recusou uma gravação daqui), carrega mesmo assim: o que estava pendente aqui fica guardado
// como cópia protegida e pode ser recuperado pelo aviso de recuperação.
function reloadFromCloudIfChanged({ conflict = false } = {}) {
    const cloud = window.FocusCloud;
    if (!cloud?.configured || !cloud.resolveOrganizerState) return Promise.resolve(false);
    if (cloudReloadInFlight) return cloudReloadInFlight;
    cloudReloadInFlight = (async () => {
        try {
            if (!conflict) {
                if (cloud.hasPendingOrganizerSave() || isUserTypingInApp()) return false;
                const remote = await cloud.peekRemoteUpdatedAt();
                if (!remote || cloud.sameTimestamp(remote, cloud.getKnownRemoteUpdatedAt())) return false;
                if (cloud.hasPendingOrganizerSave() || isUserTypingInApp()) return false;
            }
            const result = await cloud.resolveOrganizerState();
            if (!result.state) return false;

            if (sidePanel.classList.contains('active')) {
                sidePanel.classList.remove('active');
                setSidePanelMode('comparison');
                currentEditingTask = null;
            }
            closeTaskPickers();
            closeTaskContextMenu();
            closeSubtaskMenu();
            closeCompactPanels();

            applyLoadedState(result.state);
            if (prepareLoadedState() || result.pushLocal) saveState();
            rerenderAll();
            if (result.source === 'cloud') {
                cloud.showStatus(
                    result.discardedUnsyncedLocal
                        ? 'Outro dispositivo alterou seus dados: carreguei a versão mais recente. O que foi feito aqui ficou guardado para recuperação.'
                        : 'Atualizado com as alterações de outro dispositivo',
                    result.discardedUnsyncedLocal ? 'warning' : 'success'
                );
            }
            offerLocalRecovery();
            return true;
        } catch (error) {
            console.warn('Não foi possível atualizar a partir da nuvem:', error);
            return false;
        } finally {
            cloudReloadInFlight = null;
        }
    })();
    return cloudReloadInFlight;
}

// ---- Recuperação de dados guardados neste computador ----
const RECOVERY_DISMISSED_KEY = 'focusRecoveryDismissed';

function collectTaskIds(source) {
    const ids = new Set();
    (source?.inbox || []).forEach(task => task?.id && ids.add(task.id));
    (source?.blocks || []).forEach(block => (block.tasks || []).forEach(task => task?.id && ids.add(task.id)));
    return ids;
}

function collectSeriesIds(source) {
    const ids = new Set();
    const add = task => { const id = task?.recurrence?.seriesId; if (typeof id === 'string' && id) ids.add(id); };
    (source?.inbox || []).forEach(add);
    (source?.blocks || []).forEach(block => (block.tasks || []).forEach(add));
    return ids;
}

// O que uma cópia guardada tem e o estado atual não tem.
function analyzeRecoveryCandidate(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.blocks)) return null;
    const currentFolderIds = new Set((state.folders || []).map(folder => folder.id));
    const currentBlockIds = new Set(state.blocks.map(block => block.id));
    const currentTaskIds = collectTaskIds(state);
    const deletedIds = new Set((state.deletedItems || []).map(entry => entry?.item?.id).filter(Boolean));
    const currentSeries = collectSeriesIds(state);
    const currentSequence = new Set(state.recurrenceSequence || []);

    const folders = (snapshot.folders || []).filter(folder => folder?.id && !currentFolderIds.has(folder.id));
    const sequence = (snapshot.recurrenceSequence || []).filter(id => currentSeries.has(id) && !currentSequence.has(id));
    const blocks = snapshot.blocks.filter(block => block?.id && !isMyDayBlock(block) && !currentBlockIds.has(block.id));
    // Tarefas que sumiram (não estão em lugar nenhum, nem na lixeira). Ocorrências antigas de
    // repetitivas que já têm ocorrência atual ficam de fora, para não duplicar.
    const tasks = [];
    const considerTask = (task, blockId) => {
        if (!task?.id || currentTaskIds.has(task.id) || deletedIds.has(task.id)) return;
        const seriesId = task.recurrence?.seriesId;
        if (seriesId && currentSeries.has(seriesId)) return;
        tasks.push({ task, blockId });
    };
    (snapshot.inbox || []).forEach(task => considerTask(task, null));
    snapshot.blocks.forEach(block => (block.tasks || []).forEach(task => considerTask(task, block.id)));

    const total = folders.length + sequence.length + blocks.length + tasks.length;
    return total > 0 ? { snapshot, folders, sequence, blocks, tasks, total } : null;
}

function getRecoveryCandidates() {
    const cloud = window.FocusCloud;
    if (!cloud?.readProtectedBackups) return [];
    const entries = [
        ...cloud.readProtectedBackups(STORAGE_KEY).map(entry => ({
            ...entry, date: entry.savedAt || entry.protectedAt, signature: `p|${entry.protectedAt}|${entry.savedAt}`,
        })),
        // Dos backups comuns, só os que a versão antiga do app gravou ao trocar a cópia local
        // pela da nuvem (os demais são passos normais de edição, inclusive exclusões).
        ...cloud.readLocalBackups(STORAGE_KEY)
            .filter(entry => entry.reason === 'before-cloud-restore')
            .map(entry => ({ ...entry, date: entry.savedAt, signature: `b|${entry.savedAt}` })),
    ];
    return entries
        .map(entry => {
            const analysis = analyzeRecoveryCandidate(entry.state);
            return analysis ? { ...analysis, date: entry.date, signature: entry.signature } : null;
        })
        .filter(Boolean)
        // A mais completa primeiro; empate: a mais recente.
        .sort((a, b) => (b.total - a.total) || String(b.date).localeCompare(String(a.date)));
}

function readDismissedRecoveries() {
    try {
        const key = window.FocusCloud?.storageKey ? window.FocusCloud.storageKey(RECOVERY_DISMISSED_KEY) : RECOVERY_DISMISSED_KEY;
        return { key, list: JSON.parse(localStorage.getItem(key) || '[]') };
    } catch (error) {
        return { key: RECOVERY_DISMISSED_KEY, list: [] };
    }
}

function describeRecovery(candidate) {
    const parts = [];
    if (candidate.folders.length) parts.push(`pastas: ${candidate.folders.map(folder => folder.name).join(', ')}`);
    if (candidate.sequence.length) parts.push(`ordem da sequência de ${candidate.sequence.length} repetitiva(s)`);
    if (candidate.blocks.length) parts.push(`${candidate.blocks.length} bloco(s): ${candidate.blocks.map(block => block.title).join(', ')}`);
    if (candidate.tasks.length) parts.push(`${candidate.tasks.length} tarefa(s) que não estão na versão atual`);
    const date = new Date(candidate.date);
    const when = Number.isNaN(date.getTime()) ? '' : ` (salva em ${date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })})`;
    return `Encontrei neste computador uma cópia${when} com dados que não estão na versão atual — ${parts.join('; ')}.\n\nRecuperar? Nada do que existe hoje é apagado: as pastas, a sequência, os blocos e as tarefas que faltam são acrescentados.`;
}

// Acrescenta ao estado atual o que só existe na cópia guardada (não apaga nem altera o resto).
function mergeRecoveryCandidate(candidate) {
    const snapshot = candidate.snapshot;
    const cloneValue = value => JSON.parse(JSON.stringify(value));

    candidate.folders.forEach(folder => state.folders.push(cloneValue(folder)));
    const folderIds = new Set(state.folders.map(folder => folder.id));

    // Blocos que existem nos dois voltam para a pasta em que estavam.
    const snapshotBlocks = new Map(snapshot.blocks.map(block => [block.id, block]));
    state.blocks.forEach(block => {
        const old = snapshotBlocks.get(block.id);
        if (old && !isMyDayBlock(block) && folderIds.has(old.folderId)) block.folderId = old.folderId;
    });

    // Blocos que sumiram (sem as tarefas; as que faltam entram logo abaixo).
    candidate.blocks.forEach(block => state.blocks.push({ ...cloneValue(block), tasks: [] }));

    candidate.tasks.forEach(({ task, blockId }) => {
        const target = blockId ? state.blocks.find(block => block.id === blockId) : null;
        (target ? target.tasks : state.inbox).push(cloneValue(task));
    });

    // Sequência: a ordem da cópia primeiro, depois as que só existem hoje.
    const restoredOrder = (snapshot.recurrenceSequence || []).filter(id => candidate.sequence.includes(id) || (state.recurrenceSequence || []).includes(id));
    state.recurrenceSequence = [...new Set([...restoredOrder, ...(state.recurrenceSequence || [])])];

    if (snapshot.activeFolderId && folderIds.has(snapshot.activeFolderId)) state.activeFolderId = snapshot.activeFolderId;

    // A pasta "Geral" criada automaticamente some se ficou vazia.
    state.folders = state.folders.filter(folder => {
        const autoCreated = folder.name === 'Geral' && !folder.goal && !(snapshot.folders || []).some(item => item.id === folder.id);
        return !autoCreated || state.blocks.some(block => block.folderId === folder.id);
    });

    prepareLoadedState();
    saveState();
    rerenderAll();
}

let recoveryOfferOpen = false;
async function offerLocalRecovery() {
    if (recoveryOfferOpen) return;
    const dismissed = readDismissedRecoveries();
    const candidates = getRecoveryCandidates().filter(item => !dismissed.list.includes(item.signature));
    const candidate = candidates[0];
    if (!candidate) return;
    // Uma pergunta só: a resposta vale para todas as cópias encontradas agora.
    const rememberAll = () => {
        dismissed.list.push(...candidates.map(item => item.signature));
        try { localStorage.setItem(dismissed.key, JSON.stringify(dismissed.list.slice(-50))); } catch (error) { /* sem espaço: pergunta de novo depois */ }
    };
    recoveryOfferOpen = true;
    try {
        const confirmed = await showModal('Recuperar dados deste computador?', describeRecovery(candidate), {
            confirmLabel: 'Recuperar',
            cancelLabel: 'Agora não',
            danger: false,
        });
        if (confirmed) {
            mergeRecoveryCandidate(candidate);
            showToast('Dados recuperados e sincronizados.');
        }
        rememberAll();
    } finally {
        recoveryOfferOpen = false;
    }
}

// ===========================
// INIT
// ===========================
async function init() {
    initTheme();

    const user = await window.FocusCloud?.requireUser();
    if (window.FocusCloud?.configured && !user) return;

    const loaded = await loadState();
    if (!loaded) {
        // Initialize with default blocks
        state.blocks = DEFAULT_BLOCKS;
    }
    if (prepareLoadedState()) saveState();
    initFolderBar();
    scheduleReminders();
    normalizeFilterOrders(state);
    restoreCollapsedCompletedSections(state);
    applyFilterOrders();

    // Update nextColorIndex based on existing blocks
    if (state.blocks.length > 0) {
        nextColorIndex = state.blocks.length;
    }

    // Bind Search Input
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
        searchInput.value = state.searchQuery || '';
        searchInput.addEventListener('input', (e) => {
            state.searchQuery = e.target.value;
            refreshTaskVisibility();
        });
    }

    initHiddenBlocksControl();
    renderInitialView();
    initBlocksMasonry();
    renderDeletedItems();
    scheduleRecurrenceWakeUp();
    scheduleDateRefresh();
    // Ao voltar para a aba: primeiro busca o que outro dispositivo gravou, depois ativa as
    // repetições do dia. Assim uma aba esquecida aberta não grava por cima da nuvem.
    const onReturnToPage = async () => {
        await reloadFromCloudIfChanged();
        runRecurrenceActivation();
    };
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) onReturnToPage();
    });
    window.addEventListener('focus', onReturnToPage);
    // Com a aba aberta e visível, confere a nuvem a cada minuto.
    window.setInterval(() => {
        if (!document.hidden) reloadFromCloudIfChanged();
    }, 60 * 1000);
    window.FocusCloud?.setOrganizerConflictHandler?.(() => reloadFromCloudIfChanged({ conflict: true }));
    offerLocalRecovery();
}

init();

