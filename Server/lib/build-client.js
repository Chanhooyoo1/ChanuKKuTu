/**
 * 클라이언트(.ts → .js) 빌드. 이후 webpack 이 .js 를 번들/압축한다. (npm run build:client 가 둘 다 실행)
 *
 *   node build-client.js          타입 검사 + .js 출력
 *   node build-client.js --check  타입 검사만
 *
 * 그룹마다 별도의 프로그램으로 컴파일한다.
 *  - kkutu 조각(head, ready, rule_*, body, tail)은 webpack 이 하나의 IIFE 로 이어붙이므로
 *    같은 전역 범위를 공유 → 한 프로그램으로 검사한다.
 *  - 나머지 파일(global, in_*, public/js/*)은 서로 독립된 페이지 스크립트 → 파일마다 따로 검사한다.
 */
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const checkOnly = process.argv.includes('--check');
const LIB = path.join(__dirname, 'Web/lib');
const KKUTU = path.join(LIB, 'kkutu');
const PUB = path.join(__dirname, 'Web/public/js');
const VUE_ENTRIES = path.join(__dirname, 'Web/client/entries');
const CLIENT_DIST = path.join(__dirname, 'dist/client');

const cfg = ts.readConfigFile(path.join(__dirname, 'tsconfig.client.json'), ts.sys.readFile);
const baseOptions = ts.parseJsonConfigFileContent(cfg.config, ts.sys, __dirname).options;
const libOptions = Object.assign({}, baseOptions, { rootDir: LIB, outDir: CLIENT_DIST });

const vueEntryNames = new Set(
	fs.existsSync(VUE_ENTRIES)
		? fs.readdirSync(VUE_ENTRIES).filter(f => f.endsWith('.ts')).map(f => f.slice(0, -3))
		: []
);
const ambient = [path.join(LIB, 'client-ambient.d.ts')];
const tsIn = dir => fs.readdirSync(dir).filter(f => f.endsWith('.ts') && !f.endsWith('.d.ts')).map(f => path.join(dir, f));
const libTs = tsIn(LIB).filter(f => !vueEntryNames.has(path.basename(f, '.ts')));
const kkutuAll = fs.readdirSync(KKUTU).filter(f => f.endsWith('.ts')).map(f => path.join(KKUTU, f));

const groups = [{ name: 'kkutu', roots: ambient.concat(kkutuAll), emit: kkutuAll.filter(f => !f.endsWith('.d.ts') && !f.endsWith('types.ts')), options: libOptions }];
for (const f of libTs) groups.push({ name: path.relative(__dirname, f), roots: ambient.concat([f]), emit: [f], options: libOptions });
for (const f of tsIn(PUB)) groups.push({ name: path.relative(__dirname, f), roots: ambient.concat([f]), emit: [f], options: baseOptions });

const host = { getCurrentDirectory: () => __dirname, getCanonicalFileName: f => f, getNewLine: () => '\n' };
let failed = false;
for (const g of groups) {
	const program = ts.createProgram(g.roots, g.options);
	const errors = ts.getPreEmitDiagnostics(program).filter(d => d.category === ts.DiagnosticCategory.Error);
	if (errors.length) {
		failed = true;
		console.error(`# ${g.name}: ${errors.length} error(s)`);
		for (const d of errors) console.error(ts.formatDiagnostic(d, host));
		continue;
	}
	if (checkOnly) continue;
	for (const f of g.emit) {
		const res = program.emit(program.getSourceFile(f));
		if (res.emitSkipped) { failed = true; console.error('emit skipped:', f); }
	}
	console.log('built', g.name, `(${g.emit.length})`);
}
if (failed) process.exit(1);
