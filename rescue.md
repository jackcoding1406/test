# TODO LIST 웹사이트 코드 구조 설명

## 1. 전체 구조

```text
┌──────────────────────── 브라우저 ────────────────────────┐
│                                                          │
│   index.html  (뼈대: 무엇이 어디에 있는가, 색상 설정)    │
│       │                                                  │
│       ├──▶ Tailwind CDN   클래스 이름을 CSS로 변환       │
│       ├──▶ Pretendard CDN 글꼴                           │
│       ├──▶ style.css      카드, 입력칸, 모달 모양  │
│       └──▶ script.js      (동작: 채우고 반응하기)        │
│                 │    ▲                                   │
│      화면을 그림 │    │ 클릭, 입력 이벤트                │
│                 ▼    │                                   │
│               화면 (DOM)                                 │
│                                                          │
│   script.js  ◀── 읽기 / 저장 ──▶  localStorage           │
└──────────────────────────────────────────────────────────┘
```

## 2. 화면 배치 (넓은 화면)

```text
┌───────────────────────────────────────────────────────┐
│  2026년 12월                 [전체][DAY][SW][GY][OFF] │
├──────────────┬─────────────────────────┬──────────────┤
│  12월의 목표 │  달력                   │  근무 요약   │
│              │                         ├──────────────┘
├──────────────┤                         │
│  메모장      │                         │
│              │                         │
└──────────────┴─────────────────────────┘
```

창 폭이 1024px 이상이면 화면 높이에 맞춰 스크롤 없이 한 화면에 표시합니다(높이가 560px보다 낮으면 스크롤이 생깁니다). 1024px보다 좁으면 목표, 메모장, 달력, 근무 요약이 세로로 쌓이고 스크롤해서 봅니다.

## 3. HTML과 JavaScript의 연결

HTML에는 **빈 자리**만 만들어 두고, JavaScript가 `id`로 그 자리를 찾아 내용을 채웁니다.

| HTML의 `id` | 채우거나 읽는 곳 |
|---|---|
| `filterTabs` | `renderFilterTabs()` |
| `calendar` | `renderCalendar()` |
| `summary` | `renderSummary()` |
| `shiftButtons` | `createShiftButtons()`, `updateShiftButtons()` |
| `dayModal`, `modalTitle`, `memo` | `openModal()` |
| `goals`, `notepad` | `input` 이벤트 |
| `storageWarning` | `showWarning()` |

## 4. 동작 흐름

```text
[페이지 열기]
   loadState() ─▶ state ─▶ renderFilterTabs() → createShiftButtons()
                           → refresh() = renderCalendar() + renderSummary()

[날짜 클릭]
   openModal(day) ─▶ 근무 버튼 선택 (selectedShift에 임시 보관)
                     메모 입력
        ├─ 저장 ─▶ saveDay()   ─┐
        ├─ 삭제 ─▶ deleteDay() ─┤  state 변경
        │                       ▼
        │      saveState() ─▶ refresh() ─▶ closeModal()
        └─ ✕ / Esc / 배경 클릭 ─▶ requestClose() (변경이 있으면 확인)

[상단 탭 클릭]
   activeFilter 변경 ─▶ renderCalendar() (다른 근무의 날은 흐리게)

[목표, 메모장 입력]
   input 이벤트 ─▶ state.goals 또는 state.notepad 변경 ─▶ saveState()
```

핵심은 **`state`를 먼저 바꾸고, 저장한 뒤, `state`를 보고 화면을 다시 그리는** 방식입니다.

## 5. 코드 설명

줄 번호는 이 문서를 작성한 시점의 코드 기준입니다.

### `index.html`
- **7~26줄:** Tailwind를 불러오고 색상 이름(`base`, `panel`, `raised`, `line`, `mint`, `lime`)을 정합니다. 글꼴과 `style.css`도 여기서 불러옵니다.
- **33~36줄:** 헤더입니다. 제목과 근무 필터 탭 자리가 있습니다.
- **39줄:** 저장 실패 안내입니다. 평소에는 숨겨져 있습니다.
- **41줄:** 넓은 화면에서 `[12월의 목표 | 달력 | 근무 요약]` 3열로 나눕니다.
- **46~50줄:** 12월의 목표 카드입니다.
- **53~57줄:** 메모장 카드입니다. 목표 카드와 왼쪽 열의 높이를 절반씩 나눕니다.
- **61~73줄:** 달력 카드입니다. 남는 높이를 주(행)마다 똑같이 나눕니다.
- **76~79줄:** 근무 요약 카드입니다.
- **84~106줄:** `<dialog>`를 사용한 일자 상세 창입니다.
- **108줄:** `script.js`를 맨 끝에서 불러옵니다. 위의 요소들이 만들어진 뒤에 실행되어야 찾을 수 있기 때문입니다.

### `style.css`
반복해서 쓰는 모양을 모았습니다. 어두운 테마 지정, 글꼴, 카드(`.card`), 입력칸(`.field`), 모달 배경과 등장 애니메이션입니다. 운영체제에서 "동작 줄이기"를 켜면 애니메이션이 꺼집니다.

### `script.js`

#### 설정값 (1~35줄)
```js
const SHIFTS = {
  DAY: { badge: 'bg-green-300 text-neutral-900', soft: '...' },
  // SW(주황), GY(파랑), OFF(노랑)
};
```
필터 탭, 달력 배지, 선택 버튼, 근무 요약이 모두 이 객체를 사용합니다. 근무 유형을 추가하면 네 곳에 함께 반영됩니다. 다만 선택 버튼과 요약은 4칸 배치라서, 5개 이상이면 줄이 바뀔 수 있습니다.

#### 저장과 불러오기 (37~85줄)
저장되는 데이터는 이런 모양입니다.
```js
{ goals: "운동 12회", notepad: "장보기", days: { "2026-12-07": { memo: "병원 예약", shift: "SW" } } }
```
`localStorage`는 문자열만 저장하므로 `JSON.stringify`로 바꿔 저장하고 `JSON.parse`로 되돌립니다. 데이터가 손상돼 읽지 못하면 원본을 `todo-2026-12-backup` 키에 따로 보관합니다.

#### 도우미 함수와 필터 탭 (87~118줄)
`createElement()`는 태그, 클래스, 글자를 받아 요소를 만듭니다. `getTodayDay()`는 오늘이 2026년 12월일 때만 날짜를 돌려줍니다. `renderFilterTabs()`는 상단 탭을 그립니다.

#### 달력 그리기 (120~177줄)
```js
const firstWeekday = new Date(YEAR, MONTH - 1, 1).getDay(); // 2 (화요일)
const lastDay = new Date(YEAR, MONTH, 0).getDate();         // 31
```
JavaScript의 월은 0부터 시작해서 12월은 `11`입니다. "다음 달의 0일"은 이번 달의 마지막 날입니다. 빈 칸 2개를 넣은 뒤 `createDayCell()`로 31칸을 만듭니다. 날짜 칸에는 메모 전체를 줄바꿈해 보여주고, 칸보다 길면 칸 안에서 스크롤합니다. 메모는 `textContent`로 넣기 때문에 `<b>` 같은 글자를 적어도 태그로 실행되지 않습니다.

#### 근무 요약 (179~191줄)
`state.days`에서 근무 유형별 개수를 셉니다.

#### 모달 (193~268줄)
고른 근무는 `selectedShift`에 임시로 두었다가 **저장**을 눌러야 `state`에 반영됩니다. 메모와 근무가 모두 비어 있으면 그 날짜의 기록을 지웁니다.

#### 이벤트 연결과 시작 (270~306줄)
버튼과 함수를 연결하고, 첫 화면을 그립니다. `storage` 이벤트는 다른 탭에서 저장한 내용을 현재 탭에도 반영합니다.

## 6. 데이터 저장 위치

입력한 내용은 브라우저의 `localStorage`에 저장됩니다. 웹사이트를 연 상태에서 `F12` → Application(애플리케이션) → Local Storage → `todo-2026-12`에서 확인할 수 있습니다. 브라우저 데이터를 지우면 함께 삭제됩니다.
