# 끄투 서버 (KKuTu) 설치 · 실행 가이드

웹 서버(Web)와 게임 서버(Game)로 나뉜 Node.js 기반 끄투 서버입니다.
서버 코드는 TypeScript(`.ts`)로 작성하고 `.js`로 빌드해서 실행합니다. (전환 현황: `Server/lib/MIGRATION.md`)

## 1. 구조

```
settings.json              서버 이름, 프로세스 수 (web-num-cpu, game-num-cpu, game-num-inst)
Server/
  runner.js, main.js       Electron 관리 GUI (서버 on/off)
  setup.js                 의존성 설치 스크립트
  lib/
    Web/                   웹 서버 (main, db, routes, auth, public, views, lib=클라이언트 소스)
    Game/                  게임 서버 (cluster → master + slave, games/*=게임 모드, kkutu=게임 핵심)
    sub/                   공용 모듈 (global.json=서버 설정, auth.json=소셜 로그인 키, jjlog, lizard 등)
    const.ts               공용 상수 (GAME_TYPE, 포트 등)
    build-server.js        서버 TS → JS 빌드
    webpack.config.js      클라이언트 번들 빌드 (Web/lib → Web/public/js/*.min.js)
```

동작 흐름: `dist/Web/cluster.js`가 웹(80/443)을 띄우고, `dist/Game/cluster.js <번호> <CPU수>`가 게임 서버를 띄웁니다.
웹은 `GAME_SERVER_HOST:MAIN_PORTS[번호]`로 각 게임 서버에 접속합니다.

## 2. 준비물

| 항목 | 내용 |
|---|---|
| Node.js | 16 이상 권장 (TypeScript 5 사용. 기존 Dockerfile의 `node:12`는 빌드 불가) |
| PostgreSQL | DB 이름은 `global.json`의 `PG_DATABASE` (기본 `kkutu`). 빈 DB를 미리 만들어 두세요 |
| Redis | 로컬(127.0.0.1:6379) 기본 접속. 세션과 접속 상태에 사용 |

## 3. 설치

```bash
cd Server
npm install                     # Electron 등 (관리 GUI 사용 시)
npm install ./lib --prefix ./lib   # 서버 의존성  (= node setup 이 하는 일)
# 또는: cd lib && npm install
```

`lib/package.json`에 다음을 추가했습니다: `redis`(코드가 쓰는데 누락돼 있었음), `typescript`, `@types/node`, `@types/jquery`.

## 4. 설정

1. **`Server/lib/sub/global.json`** — 서버 핵심 설정
   - `MAIN_PORTS`: 게임 서버 포트 목록 (현재 3개)
   - `GAME_SERVER_HOST`: 웹 → 게임 서버 접속 주소
   - `PG_HOST / PG_PORT / PG_USER / PG_PASSWORD / PG_DATABASE`: PostgreSQL 접속 정보
   - `PASS`, `ADMIN`: 관리자 비밀번호와 관리자 계정 ID 목록
   - `IS_SECURED`, `SSL_OPTIONS`: HTTPS 사용 여부와 인증서 경로. **로컬 테스트는 `IS_SECURED: false`로 바꾸세요** (true면 443 + 인증서 파일 필요)
2. **`Server/lib/sub/auth.json`** — 소셜 로그인(12종) 클라이언트 ID/Secret. 쓰는 것만 채우면 됩니다.
3. **`settings.json`** — 프로세스 수 (`web-num-cpu`, `game-num-cpu`, `game-num-inst`)
4. **`Server/lib/sub/pub.txt`** — 파일이 있으면 공개(public) 모드

> ⚠ `global.json` / `auth.json`에는 실제 비밀번호·키·관리자 ID가 들어 있습니다. 저장소에 올리거나 압축해서 공유하지 마시고, 이미 공유했다면 값을 교체하세요.

## 5. 빌드

서버와 클라이언트 모두 TypeScript 소스(`.ts`)에서 `.js`를 만들어 실행합니다. `Server/lib`에서 실행합니다.

```bash
cd Server/lib
npm run build           # = build:server + build:client (전체)
npm run build:server    # 서버 TS → JS  (Game/kkutu.js, Web/db.js, Game/master.js ...)
npm run build:client    # 클라이언트 TS → JS → webpack (Web/public/js/*.min.js, in_game_kkutu.js)
```

- `npm run check:server` / `npm run check:client` : 타입 검사만 (파일 출력 없음)
- `build-server.js`의 `MIGRATED` 목록에 있는 파일만 `.js`로 출력됩니다. 새로 `.ts`로 옮긴 파일은 목록에 추가하세요.
- 클라이언트는 `Web/lib/kkutu/*.ts`를 한 프로그램으로 검사한 뒤 같은 위치에 `.js`를 출력하고, webpack이 그 `.js`를 번들합니다. 타입 보강은 `Web/lib/client-ambient.d.ts`, `Web/lib/kkutu/globals.d.ts`에 있습니다.
- **`.ts`를 수정했으면 반드시 다시 빌드해야 반영됩니다.** (실행·배포되는 것은 `.js`)
- `Game/kkutu.js`는 소스(`kkutu.ts`)에서만 만들어집니다. 이 파일이 없으면 게임 서버가 시작되지 않습니다.
- `Web/lib/in_game_kkutu.js`는 webpack이 만드는 결과물이므로 직접 수정하지 마세요.

## 6. 실행

### 방법 A — 터미널에서 직접 (권장)

PostgreSQL과 Redis를 먼저 켠 뒤:

```bash
cd Server/lib

# 게임 서버: 인자 = <서버번호> <CPU수>. MAIN_PORTS 개수만큼 각각 실행
node dist/Game/cluster.js 0 1
node dist/Game/cluster.js 1 1
node dist/Game/cluster.js 2 1

# 웹 서버: 인자 = <CPU수>
node dist/Web/cluster.js 1
```

접속: `http://localhost` (IS_SECURED=true면 `https://도메인`).
게임 서버를 먼저 띄운 뒤 웹을 켜야 서버 목록에 정상 표시됩니다.

### 방법 B — 관리 GUI (Electron)

```bash
cd Server
npm start        # 창에서 메뉴 [서버 → 켜기] (Ctrl+O), 끄기 (Ctrl+P)
```

`runner.js`가 `settings.json`의 값대로 웹 1개 + 게임 서버 `game-num-inst`개를 자동으로 띄웁니다.

### 방법 C — Docker

```bash
docker compose up --build
```

- 구성: `web`(80/443), `game`(게임 서버 3개를 한 컨테이너에서 실행), `db`(PostgreSQL 11), `redis`(6)
- 접속 주소는 환경변수가 `sub/global.json`보다 우선합니다: `PG_HOST/PG_PORT/PG_USER/PG_PASSWORD/PG_DATABASE`, `REDIS_HOST/REDIS_PORT`, `GAME_SERVER_HOST`. 기본값은 `docker-compose.yml`의 `x-kkutu-env`에 있습니다.
- 이미지 빌드 중에 `npm run build:server`와 `npm run build`가 자동 실행됩니다. (`node:18`)
- **`IS_SECURED`가 true이면** 인증서가 필요하므로, 컨테이너로 로컬 테스트할 때는 `global.json`에서 false로 바꾸세요.
- `MAIN_PORTS`를 바꾸면 `docker-compose.yml`의 `game` 포트(마스터 `MAIN_PORTS[i]`, 채널 워커 `MAIN_PORTS[i]+416+n`)와 `command`의 서버 개수도 맞춰야 합니다.
- 로그인 정보(`PG_PASSWORD` 등)는 예시 값입니다. 운영 시 바꾸세요.

## 7. 포트 정리

| 용도 | 포트 |
|---|---|
| 웹 | 80 (HTTPS 사용 시 443) |
| 게임 서버 i 의 마스터 | `MAIN_PORTS[i]` |
| 게임 서버 i 의 채널 워커 | `MAIN_PORTS[i] + 416 + 채널번호` |
| PostgreSQL / Redis | 5432 / 6379 |

## 8. 문제 해결

| 증상 | 원인 / 조치 |
|---|---|
| `Cannot find module './kkutu'` | `npm run build:server` 미실행 |
| `Cannot find module 'redis'` | `npm install` 재실행 (이번에 package.json에 추가) |
| DB 접속 오류가 반복 출력 | PG 접속 정보와 DB(`PG_DATABASE`) 생성 여부 확인 |
| 웹은 뜨는데 게임 서버가 안 보임 | 게임 서버 미실행, `GAME_SERVER_HOST`/`MAIN_PORTS` 불일치, 방화벽 |
| HTTPS 시작 시 파일 읽기 오류 | `SSL_OPTIONS` 경로 확인 또는 `IS_SECURED: false` |
| 화면이 예전 그대로 | `npm run build` 후 브라우저 캐시 삭제 |
| `KKUTU_ERROR.log`의 `reading 'admin'` | `kkutu.ts`의 `Room.ready` 쪽 기존 버그 |

## 9. 이번 전환에서 알아둘 것

- DB 모듈은 이제 `import { DB } from '../Web/db'` 형태(`exports.DB`)입니다. 기존 JS 소비자(`Web/main.js`, `routes/*`, `sub/webinit.js`)는 `require(...).DB`로 바꿨습니다.
- 서버 TS 모듈은 `"use strict"`로 컴파일됩니다. 선언 없이 쓰던 전역 변수는 타입 검사에서 걸러내 선언을 추가했습니다 (`crossword`의 `key`, `picturequiz`의 `ROBOT_CATCH_RATE`/`ROBOT_TYPE_COEF`).
- 게스트 신고는 `GUEST_PERMISSION.report`(기본 `false`)로 제어합니다. 허용하려면 `Game/master.ts`에서 `true`로 바꾸세요.
- `picturequiz`의 로봇 상수는 같은 계열인 `jaqwi`/`moqwi`/`scramble`과 같은 값(`[0.05, 0.1, 0.3, 0.5, 0.7, 1]`)을 씁니다.
- `kkutu.ts`의 외부 훅은 `KKuTu.hooks.onClientMessage / onClientClosed`로 설정합니다.
- 서버 쪽은 전부 TS 입니다 (`Web/main`, `cluster`, `routes/*`, `sub/*` 포함). `Web/main.ts`는 기존의 축약본을 버리고 `main.js` 전체를 옮긴 것입니다.
- `sub/webinit`의 `MOBILE_AVAILABLE`은 `WebInit.setMobileAvailable([...])`로 설정합니다.
- 클라이언트(`Web/lib/*`, `Web/lib/kkutu/*`, `Web/public/js/{wordbook,unified-peer-page}`)도 TS로 전환했습니다. `kkutu/*` 조각은 webpack에서 하나의 IIFE로 합쳐지므로 모듈 없는 스크립트(ambient 전역) 방식을 유지했습니다.
- 의도한 동작 수정: `rule_wordstack`의 중복 `restGoing` 제거, `tail`의 `secureEnvironment`를 try/catch로 감쌈.
- 미사용 `Web/const.js`와 중복 `ts-refactor/`는 삭제했습니다. 관리 페이지(`/gwalli`) 스크립트는 `Web/lib/in_gwalli.ts` 하나로 통합했습니다 (이전에는 `in_admin`/`in_gwalli` 복사본 두 개였고, 페이지가 찾는 `in_gwalli.min.js`는 생성되지 않았습니다).
- Docker 이미지는 실제로 빌드해 보지 못했습니다. 첫 실행 때 `docker compose up --build` 로그를 확인하세요.
- `main.ts`에서 쓰이지 않던 `dddos` import는 뺐습니다 (원래도 주석 처리된 코드에서만 사용).
