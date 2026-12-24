// 달력 기준 값
const YEAR = 2026;
const MONTH = 12;
const STORAGE_KEY = 'todo-2026-12';
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const HOLIDAYS = { 25: '성탄절' };

// 근무 유형과 색상 (유형을 추가하거나 바꿀 때는 여기만 수정)
const SHIFTS = {
  DAY: { badge: 'bg-green-300 text-neutral-900', soft: 'bg-gradient-to-br from-green-100 to-green-300' },
  SW: { badge: 'bg-orange-300 text-neutral-900', soft: 'bg-gradient-to-br from-orange-100 to-orange-300' },
  GY: { badge: 'bg-blue-300 text-neutral-900', soft: 'bg-gradient-to-br from-blue-100 to-blue-300' },
  OFF: { badge: 'bg-yellow-200 text-neutral-900', soft: 'bg-gradient-to-br from-yellow-50 to-yellow-200' },
};

const elements = {
  filterTabs: document.getElementById('filterTabs'),
  warning: document.getElementById('storageWarning'),
  goals: document.getElementById('goals'),
  notepad: document.getElementById('notepad'),
  calendar: document.getElementById('calendar'),
  summary: document.getElementById('summary'),
  modal: document.getElementById('dayModal'),
  modalTitle: document.getElementById('modalTitle'),
  shiftButtons: document.getElementById('shiftButtons'),
  memo: document.getElementById('memo'),
  saveButton: document.getElementById('saveButton'),
  deleteButton: document.getElementById('deleteButton'),
  closeButton: document.getElementById('closeButton'),
};

let state = loadState();
let selectedDay = null; // 모달에서 편집 중인 날짜
let selectedShift = ''; // 저장 전 임시 근무 유형
let activeFilter = ''; // 상단 탭에서 고른 근무 유형 ('' 은 전체)

// 화면 경고 표시
function showWarning(message) {
  elements.warning.textContent = message;
  elements.warning.classList.remove('hidden');
}

// 저장된 데이터 불러오기
function loadState() {
  const empty = { goals: '', notepad: '', days: {} };
  let raw = null;

  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return {
      goals: typeof parsed.goals === 'string' ? parsed.goals : '',
      notepad: typeof parsed.notepad === 'string' ? parsed.notepad : '',
      days: parsed.days && typeof parsed.days === 'object' ? parsed.days : {},
    };
  } catch (error) {
    // 손상된 데이터는 덮어쓰기 전에 따로 보관
    try {
      if (raw) localStorage.setItem(`${STORAGE_KEY}-backup`, raw);
    } catch (backupError) {
      console.error(backupError);
    }
    console.error(error);
    // DOM 요소 준비 이후에 안내
    queueMicrotask(() => showWarning('저장된 데이터를 불러오지 못했습니다.'));
    return empty;
  }
}

// 데이터 저장
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    elements.warning.classList.add('hidden');
  } catch (error) {
    console.error(error);
    showWarning('저장에 실패했습니다. 브라우저의 저장 공간 설정을 확인해 주세요.');
  }
}

// "2026-12-05" 형식의 키 생성
function toDateKey(day) {
  return `${YEAR}-${MONTH}-${String(day).padStart(2, '0')}`;
}

// 태그, 클래스, 텍스트로 요소 생성
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

// 오늘이 2026년 12월이면 날짜(일), 아니면 null
function getTodayDay() {
  const today = new Date();
  return today.getFullYear() === YEAR && today.getMonth() === MONTH - 1 ? today.getDate() : null;
}

// 상단 근무 필터 탭
function renderFilterTabs() {
  const tabs = ['', ...Object.keys(SHIFTS)].map((name) => {
    const isActive = name === activeFilter;
    const style = isActive ? 'bg-mint text-neutral-900' : 'bg-panel text-neutral-400 hover:text-white';
    const tab = createElement('button', `rounded-full px-4 py-1.5 text-sm font-semibold ${style}`, name || '전체');
    tab.type = 'button';
    tab.setAttribute('aria-pressed', String(isActive));
    tab.addEventListener('click', () => {
      activeFilter = name;
      renderFilterTabs();
      renderCalendar();
      elements.filterTabs.querySelector('[aria-pressed="true"]').focus();
    });
    return tab;
  });
  elements.filterTabs.replaceChildren(...tabs);
}

// 달력의 날짜 한 칸
function createDayCell(day) {
  const weekday = new Date(YEAR, MONTH - 1, day).getDay();
  const data = state.days[toDateKey(day)] || {};
  const shift = SHIFTS[data.shift];
  const holiday = HOLIDAYS[day];
  const isToday = getTodayDay() === day;

  const cell = createElement(
    'button',
    'relative flex min-h-[76px] min-w-0 flex-col overflow-hidden items-start gap-1 rounded-2xl border p-1 text-left transition hover:-translate-y-0.5 hover:border-neutral-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-mint sm:min-h-[112px] sm:p-2 lg:min-h-0 lg:gap-0.5 lg:p-1.5 xl:gap-1 xl:p-2 '
      + (isToday ? 'border-mint bg-mint/10 ring-1 ring-mint' : 'border-line bg-transparent')
      + (activeFilter && data.shift !== activeFilter ? ' opacity-25' : ''),
  );
  cell.type = 'button';
  cell.dataset.day = day;

  let color = 'text-neutral-200';
  if (weekday === 0 || holiday) color = 'text-red-400';
  else if (weekday === 6) color = 'text-blue-400';

  // 날짜 옆에 근무 배지 표시 (칸이 좁으면 다음 줄로 넘어감)
  const header = createElement('span', 'flex w-full flex-wrap items-center gap-1 sm:gap-1.5');
  header.append(createElement('span', `text-sm font-bold ${color}`, day));
  if (shift) {
    header.append(createElement('span', `rounded-md px-1 text-[10px] font-bold leading-5 sm:px-2 sm:text-xs lg:px-1 lg:text-[10px] xl:px-2 xl:text-xs ${shift.badge}`, data.shift));
  }
  if (data.memo) {
    header.append(createElement('span', 'absolute right-1 top-2 h-1.5 w-1.5 rounded-full bg-mint sm:hidden'));
  }
  cell.append(header);

  if (holiday) {
    cell.append(createElement('span', 'w-full truncate text-[10px] font-medium text-red-400 sm:text-xs', holiday));
  }
  if (data.memo) {
    // 메모 전체를 줄바꿈해 표시하고, 칸보다 길면 칸 안에서 스크롤
    cell.append(createElement('span', 'memo-preview hidden min-h-0 w-full flex-1 overflow-y-auto whitespace-pre-wrap break-words text-xs leading-4 text-neutral-400 [scrollbar-width:thin] sm:block lg:text-[11px] xl:text-xs', data.memo));
    cell.title = data.memo;
  }

  const label = [`${MONTH}월 ${day}일 ${WEEKDAYS[weekday]}요일`, holiday, isToday && '오늘', shift && data.shift, data.memo && '메모 있음'];
  cell.setAttribute('aria-label', label.filter(Boolean).join(', '));
  cell.addEventListener('click', () => openModal(day));
  return cell;
}

// 달력 전체
function renderCalendar() {
  const firstWeekday = new Date(YEAR, MONTH - 1, 1).getDay();
  const lastDay = new Date(YEAR, MONTH, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstWeekday; i += 1) cells.push(createElement('div', ''));
  for (let day = 1; day <= lastDay; day += 1) cells.push(createDayCell(day));

  elements.calendar.replaceChildren(...cells);
}

// 월간 근무 일수 요약
function renderSummary() {
  const items = Object.entries(SHIFTS).map(([name, shift]) => {
    const count = Object.values(state.days).filter((data) => data.shift === name).length;
    const item = createElement('div', `flex min-h-0 flex-col-reverse justify-center gap-1 overflow-hidden rounded-2xl px-4 py-3 text-neutral-900 lg:flex-row lg:items-center lg:justify-between lg:gap-2 lg:rounded-xl lg:px-3 lg:py-0 ${shift.soft}`);
    item.append(
      createElement('dt', 'text-xs font-bold text-neutral-600', name),
      createElement('dd', 'text-2xl font-bold lg:text-base lg:leading-5', `${count}일`),
    );
    return item;
  });
  elements.summary.replaceChildren(...items);
}

// 모달의 근무 선택 버튼 (선택 상태 반영)
function updateShiftButtons() {
  elements.shiftButtons.querySelectorAll('button').forEach((button) => {
    const isSelected = button.dataset.shift === selectedShift;
    const style = isSelected
      ? `${SHIFTS[button.dataset.shift].badge} border-transparent ring-2 ring-white`
      : 'border-line bg-raised text-neutral-300 hover:text-white';
    button.className = `rounded-full border py-2 text-sm font-bold ${style}`;
    button.setAttribute('aria-pressed', String(isSelected));
  });
}

function createShiftButtons() {
  Object.keys(SHIFTS).forEach((name) => {
    const button = createElement('button', '', name);
    button.type = 'button';
    button.dataset.shift = name;
    button.addEventListener('click', () => {
      // 같은 버튼을 다시 누르면 해제
      selectedShift = selectedShift === name ? '' : name;
      updateShiftButtons();
    });
    elements.shiftButtons.append(button);
  });
}

function openModal(day) {
  const data = state.days[toDateKey(day)] || {};
  const weekday = WEEKDAYS[new Date(YEAR, MONTH - 1, day).getDay()];

  selectedDay = day;
  selectedShift = data.shift || '';
  elements.modalTitle.textContent = `${MONTH}월 ${day}일 (${weekday})`;
  elements.memo.value = data.memo || '';
  updateShiftButtons();
  elements.modal.showModal();
}

function closeModal() {
  const day = selectedDay;
  elements.modal.close();
  elements.calendar.querySelector(`[data-day="${day}"]`)?.focus();
}

// 저장하지 않은 변경이 있으면 확인 후 닫기
function requestClose() {
  const data = state.days[toDateKey(selectedDay)] || {};
  const isChanged = elements.memo.value !== (data.memo || '') || selectedShift !== (data.shift || '');
  if (isChanged && !confirm('저장하지 않은 내용이 있습니다. 닫을까요?')) return;
  closeModal();
}

function refresh() {
  renderCalendar();
  renderSummary();
}

function saveDay() {
  const key = toDateKey(selectedDay);
  const memo = elements.memo.value.trim() ? elements.memo.value : '';

  if (memo || selectedShift) state.days[key] = { memo, shift: selectedShift };
  else delete state.days[key];

  saveState();
  refresh();
  closeModal();
}

function deleteDay() {
  if (!confirm(`${MONTH}월 ${selectedDay}일의 메모와 근무를 삭제할까요?`)) return;
  delete state.days[toDateKey(selectedDay)];
  saveState();
  refresh();
  closeModal();
}

elements.goals.addEventListener('input', () => {
  state.goals = elements.goals.value;
  saveState();
});
elements.notepad.addEventListener('input', () => {
  state.notepad = elements.notepad.value;
  saveState();
});
elements.saveButton.addEventListener('click', saveDay);
elements.deleteButton.addEventListener('click', deleteDay);
elements.closeButton.addEventListener('click', requestClose);

// Esc 키와 배경 클릭도 같은 닫기 절차를 사용
elements.modal.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  requestClose();
});
elements.modal.addEventListener('click', (event) => {
  if (event.target === elements.modal) requestClose();
});

// 다른 탭에서 저장한 내용 반영 (덮어쓰기 방지)
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  state = loadState();
  elements.goals.value = state.goals;
  elements.notepad.value = state.notepad;
  refresh();
});

// 초기 렌더링
elements.goals.value = state.goals;
elements.notepad.value = state.notepad;
renderFilterTabs();
createShiftButtons();
refresh();
