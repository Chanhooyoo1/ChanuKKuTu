# JS → TS 전환 현황

빌드: `npm i -D typescript @types/node` 후 `node build-server.js` (`--check` 는 타입 검사만).
`build-server.js` 의 `MIGRATED` 목록에 있는 파일만 `.js` 로 출력됩니다.

## 전환 완료
sub: lizard, jjlog, secure, recaptcha, checkpub, unified-ticket, unified-peers, ajae
Game: cluster, games/_form, games/typing_const, sub/webinit, sub/collection
Web: main, cluster, routes/*, unified-peer-client, unified-peer-view, unified-browser-session, unified-server, auth/* (13), db
Game: kkutu, master, slave, shop, robot, games/* 전체 (13)
const

## 수정한 기존 오류
- Game/kkutu.ts: `if (x: any)` 형태의 잘못된 타입 주입 93건 제거 (파싱 불가 → 타입검사 통과)

## 남은 JS
클라이언트: 전환 완료. `build-client.js`가 kkutu 조각 전체를 한 프로그램으로, 나머지 엔트리는 각각 타입 검사하고 `.js`를 같은 위치에 출력 → webpack이 `.js`를 번들. 타입 보강: Web/lib/client-ambient.d.ts, Web/lib/kkutu/globals.d.ts.
정리 완료: 미사용 Web/const.js, 중복 ts-refactor/ 삭제. in_admin과 in_gwalli는 Web/lib/in_gwalli.ts 하나로 통합(webpack이 in_gwalli.min.js 생성, /gwalli 페이지가 이 파일을 로드).
Web/const.js 는 미사용 옛 복사본. in_game_kkutu.js 는 빌드 산출물.

