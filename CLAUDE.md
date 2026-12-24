# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 프로젝트 개요

2026년 12월 한 달용 개인 TODO 웹사이트입니다. 달력, 월간 목표, 메모장, 날짜별 메모, 근무 스케줄(DAY, SW, GY, OFF)을 다룹니다.

HTML, CSS, JavaScript와 Tailwind CDN만 쓰는 것은 이 프로젝트에서 사용자가 직접 정한 선택입니다. 전역 설정의 React, TypeScript 선호를 이유로 옮기지 마세요.

## 실행과 확인

빌드, 린트, 테스트 도구와 패키지 관리자가 없고 git 저장소도 아닙니다. `index.html`을 브라우저에서 열면 실행됩니다(`Start-Process index.html`). 서버 없이 `file://`로 열어 쓰므로 `type="module"`이나 `fetch`로 로컬 파일을 읽는 구조는 쓸 수 없습니다. Tailwind와 글꼴은 CDN에서 받아 인터넷 연결이 필요합니다.

변경 후에는 브라우저에서 다음을 확인합니다.
- 저장한 내용이 새로고침 후에도 남는지
- 창 폭 1024px 이상에서 페이지 스크롤이 생기지 않는지(1024×600처럼 낮은 창 포함)
- 휴대폰 폭(360px)에서 가로 스크롤이 없는지

## 구조

- **상태 → 저장 → 다시 그리기:** `script.js`는 전역 `state`를 먼저 바꾸고 `saveState()`로 저장한 뒤 `refresh()`로 달력과 근무 요약을 통째로 다시 그립니다. 그려진 DOM을 직접 고치지 않습니다.
- **저장 형식:** `localStorage` 키 `todo-2026-12`에 `{ goals, notepad, days: { "2026-12-05": { memo, shift } } }`를 둡니다. 최상위 필드를 추가하면 `loadState()`의 기본값과 반환 객체에도 넣어야 합니다. 빠뜨리면 새로고침 후 다음 저장 때 그 값이 사라집니다. 입력칸이라면 `storage` 이벤트 처리와 초기 렌더링에도 값을 넣어야 합니다.
- **사용자 입력 출력:** `innerHTML`을 쓰지 않고 `createElement()`(`textContent`)를 사용합니다.
- **근무 유형:** `SHIFTS` 객체에서 탭, 배지, 선택 버튼, 요약이 만들어집니다. 다만 4칸 배치(`index.html`의 `grid-cols-4`, `lg:grid-rows-4`)는 유형 수를 바꾸면 함께 고쳐야 합니다.
- **한 화면 배치:** `lg` 이상에서는 `h-screen`부터 달력 칸까지 `min-h-0`과 `flex-1`이 이어져 높이를 나눕니다. 중간 요소에서 하나라도 빠지면 페이지에 스크롤이 생깁니다. 날짜 칸이 작아서 긴 메모는 칸 안에서 스크롤됩니다.
- **스타일 위치:** 색상 이름(`base`, `panel`, `mint` 등)은 `index.html`의 `tailwind.config`에 정의합니다. 클래스는 HTML과 `script.js` 문자열 양쪽에 있습니다. `style.css`에는 `.card`, `.field`, 모달 효과처럼 반복되거나 유틸리티로 쓰기 어려운 것만 둡니다(`.card`의 색은 `panel` 값을 직접 적어 둔 것입니다).

## 문서

- `ROADMAP.md`: 요구사항과 화면 구성
- `rescue.md`: 코드 구조 설명. 코드의 **줄 번호**가 적혀 있어 `index.html`이나 `script.js`를 고치면 함께 갱신해야 합니다.
