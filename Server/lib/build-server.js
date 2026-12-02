/**
 * 서버(.ts → .js) 점진 전환 빌드
 *
 *   node build-server.js          타입 검사 + 아래 MIGRATED 목록만 .js 로 출력
 *   node build-server.js --check  타입 검사만
 *
 * 목록 밖의 .ts (kkutu.ts, main.ts, db.ts 등)는 import 로 끌려와도 출력하지 않는다.
 * (아직 대응하는 .js 와 모듈 형태가 달라 덮어쓰면 서버가 깨지는 파일들)
 * 파일 하나를 전환하고 검증이 끝나면 목록에 추가한다.
 */
const path = require('path');
const ts = require('typescript');

const MIGRATED = [
	'sub/paths',
	'sub/lizard', 'sub/jjlog', 'sub/secure', 'sub/recaptcha', 'sub/checkpub',
	'sub/unified-ticket', 'sub/unified-peers', 'sub/ajae',
	'Game/cluster', 'Game/games/_form', 'Game/games/typing_const',
	'Web/central-connect', 'Web/unified-browser-session', 'Web/unified-server',
	'Web/auth/auth_daldalso', 'Web/auth/auth_discord', 'Web/auth/auth_facebook', 'Web/auth/auth_github',
	'Web/auth/auth_google', 'Web/auth/auth_instagram', 'Web/auth/auth_kakao', 'Web/auth/auth_line',
	'Web/auth/auth_naver', 'Web/auth/auth_spotify', 'Web/auth/auth_twitch',
	'Web/auth/example',
	'const', 'Web/db',
	'sub/webinit', 'sub/collection', 'Web/unified-peer-client', 'Web/cluster', 'Web/main',
	'Web/routes/admin', 'Web/routes/consume', 'Web/routes/login', 'Web/routes/major', 'Web/routes/wordsearch',
	'Game/kkutu', 'Game/master', 'Game/slave', 'Game/shop', 'Game/robot',
	'Game/games/all', 'Game/games/classic', 'Game/games/crossword', 'Game/games/cw_maker', 'Game/games/daneo', 'Game/games/hunmin', 'Game/games/jaqwi', 'Game/games/moqwi', 'Game/games/picturequiz', 'Game/games/scramble', 'Game/games/sock', 'Game/games/speedquiz', 'Game/games/typing', 'Game/games/wordstack'
];

const checkOnly = process.argv.includes('--check');
const cfgPath = path.join(__dirname, 'tsconfig.server.json');
const cfg = ts.readConfigFile(cfgPath, ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(cfg.config, ts.sys, __dirname);
const roots = MIGRATED.map(f => path.join(__dirname, f + '.ts'));
const typeRoots = [path.join(__dirname, 'server-globals.d.ts')];
const program = ts.createProgram(roots.concat(typeRoots), parsed.options);

let failed = false;
const diags = ts.getPreEmitDiagnostics(program).filter(d => d.category === ts.DiagnosticCategory.Error);
for (const d of diags) {
	failed = true;
	console.error(ts.formatDiagnostic(d, { getCurrentDirectory: () => __dirname, getCanonicalFileName: f => f, getNewLine: () => '\n' }));
}
if (failed) process.exit(1);

if (!checkOnly) {
	for (const r of roots) {
		const sf = program.getSourceFile(r);
		const res = program.emit(sf);
		if (res.emitSkipped) { console.error('emit skipped:', r); process.exit(1); }
		console.log('built', path.join('dist', path.relative(__dirname, r.replace(/\.ts$/, '.js'))));
	}
}
