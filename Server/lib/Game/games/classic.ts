/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */

import Const = require('../../const');
import Lizard = require('../../sub/lizard');
var DB;
var DIC;

const ROBOT_START_DELAY = Const.ROBOT_START_DELAY;
const ROBOT_TYPE_COEF = Const.ROBOT_TYPE_COEF;
const ROBOT_THINK_COEF = Const.ROBOT_THINK_COEF;
const ROBOT_HIT_LIMIT = [0, 0, 0, 0, 0, 0];
const ROBOT_LENGTH_LIMIT = Const.ROBOT_LENGTH_LIMIT;
const getMission = Const.getMission;
const shuffle = Const.shuffle;

export const init = function (_DB, _DIC) {
	DB = _DB;
	DIC = _DIC;
};
export const getTitle = function () {
	var R = new Lizard.Tail();
	var my = this;
	var l = my.rule;
	var EXAMPLE;
	var eng, ja;

	if (!l) {
		R.go("undefinedd");
		return R;
	}
	if (!l.lang) {
		R.go("undefinedd");
		return R;
	}
	EXAMPLE = Const.EXAMPLE_TITLE[l.lang];
	my.game.dic = {};
	my.game._autoCache = {};
	my.game._wishCache = {};
	// (버그 수정) my.start()는 my.game 객체를 새로 만들지 않고 재사용하기 때문에,
	// 예전에 쿵쿵따(KAT/KKT)로 플레이해서 my.game.wordLength가 3으로 설정된 적이 있으면
	// 그 뒤 방장이 끝말잇기 등 글자수 제한이 없는 모드로 바꿔도 값이 그대로 남아있었습니다.
	// 그 결과 모드를 바꿔도 계속 3글자 단어만 강제되는 문제가 있었습니다.
	// 매 게임 시작(getTitle) 시점에 일단 0(글자수 제한 없음)으로 초기화한 뒤,
	// 쿵쿵따 계열(KAT/KKT)일 때만 다시 3으로 설정하도록 수정합니다.
	// (이어달리기 규칙 - 이이/삼삼/삼사/사미 - 에 의한 wordLength 설정은 이후 roundReady()에서 별도로 처리됩니다.)
	my.game.wordLength = 0;

	switch (Const.GAME_TYPE[my.mode]) {
		case 'EKT':
		case 'ESH':
			eng = "^" + String.fromCharCode(97 + Math.floor(Math.random() * 26));
			break;
		case 'KAT':
		case 'KKT':
			my.game.wordLength = 3;
			ja = 44032 + 588 * Math.floor(Math.random() * 18);
			eng = "^[\\u" + ja.toString(16) + "-\\u" + (ja + 587).toString(16) + "]";
			break;
		case 'KMH':
		case 'KRH':
		case 'KSH':
		case 'KKK':
		case 'KAP':
			ja = 44032 + 588 * Math.floor(Math.random() * 18);
			eng = "^[\\u" + ja.toString(16) + "-\\u" + (ja + 587).toString(16) + "]";
			break;
	}
	function tryTitle(h) {
		if (h > 50) {
			R.go(EXAMPLE);
			return;
		}
		var findArgs = [
			['_id', new RegExp(eng + ".{" + Math.max(1, my.round - 1) + "}$")]
		];

		if (l.lang == "ko") {
			if (!my.opts.moreword) findArgs.push(['type', Const.KOR_GROUP]);
		} else {
			findArgs.push(['_id', Const.ENG_ID]);
		}

		my.getWordTable(l.lang).find.apply(my.getWordTable(l.lang), findArgs).limit(20).on(function ($md) {
			var list;

			if ($md.length) {
				list = shuffle($md);
				checkTitle(list.shift()._id).then(onChecked);

				function onChecked(v) {
					if (v) R.go(v);
					else if (list.length) checkTitle(list.shift()._id).then(onChecked);
					else R.go(EXAMPLE);
				}
			} else {
				tryTitle(h + 10);
			}
		});
	}
	function checkTitle(title) {
		var R = new Lizard.Tail();
		var i, list = [];
		var len;

		if (title == null) {
			R.go(null);
		} else {
			len = title.length;
			for (i = 0; i < len; i++) list.push(getAuto.call(my, title[i], getSubChar.call(my, title[i]), 2));

			Lizard.all(list).then(function (res) {
				for (i in res) {
					if (!res[i] || res[i].length <= 5) return R.go(null);
				}

				return R.go(title);
			});
		}
		return R;
	}
	tryTitle(10);

	return R;
};
export const roundReady = function () {
	var my = this;
	if (!my.game.title) return;

	clearTimeout(my.game.turnTimer);
	clearTimeout(my.game.robotTimer);
	clearTimeout(my.game._turnT);
	my.game.loading = false;
	my.game._turnEndRetry = 0;
	my.game.round++;
	my.game.roundTime = my.time * 1000;
	if (my.game.round <= my.round) {
		my.game.char = my.game.title[my.game.round - 1];
		my.game.subChar = getSubChar.call(my, my.game.char);
		my.game.chain = [];
		my.game.pendingAttack = false;
		if (my.opts.mission) my.game.mission = getMission(my.rule.lang);
		if (my.connRule === 'ii') {
			my.game.wordLength = 2;
		} else if (my.connRule === 'sasa') {
			my.game.wordLength = 4;
		} else if (my.connRule === 'sami') {
			my.game.wordLength = 2;
		} else if (my.connRule === 'samsam') {
			my.game.wordLength = 3;
		}

		my.byMaster('roundReady', {
			round: my.game.round,
			char: my.game.char,
			subChar: my.game.subChar,
			mission: my.game.mission
		}, true);
		my.game.turnTimer = setTimeout(my.turnStart, 2400);
	} else {
		my.roundEnd();
	}
};
export const turnStart = function (force) {
	var my = this;
	var speed;
	var si;

	if (!my.game.chain) return;
	my.game.roundTime = Math.min(my.game.roundTime, Math.max(10000, 150000 - my.game.chain.length * 1500));
	speed = my.getTurnSpeed(my.game.roundTime);
	clearTimeout(my.game.turnTimer);
	clearTimeout(my.game.robotTimer);
	clearTimeout(my.game._turnT);
	my.game.loading = false;
	my.game._turnEndRetry = 0;
	my.game.late = false;
	my.game.turnTime = 15000 - 1400 * speed;
	my.game.turnAt = (new Date()).getTime();
	if (my.connRule === 'sami') {
		my.game.wordLength = (my.game.wordLength == 3) ? 2 : 3;
	}

	my.byMaster('turnStart', {
		turn: my.game.turn,
		char: my.game.char,
		subChar: my.game.subChar,
		speed: speed,
		roundTime: my.game.roundTime,
		turnTime: my.game.turnTime,
		mission: my.game.mission,
		wordLength: my.game.wordLength,
		seq: force ? my.game.seq : undefined
	}, true);
	my.game.turnTimer = setTimeout(my.turnEnd, Math.min(my.game.roundTime, my.game.turnTime + 100));
	if (si = my.game.seq[my.game.turn]) if (si.robot) {
		si._done = [];
		my.readyRobot(si);
	}
};
export const turnEnd = function () {
	var my = this;
	var target;
	var score;

	if (!my.game.seq) return;
	target = DIC[my.game.seq[my.game.turn]] || my.game.seq[my.game.turn];

	// (버그 수정) loading 상태가 해제되지 않을 경우 무한 재시도를 방지합니다.
	// 최대 10회(약 1초)까지만 대기하고 이후에는 강제로 진행합니다.
	if (my.game.loading) {
		my.game._turnEndRetry = (my.game._turnEndRetry || 0) + 1;
		if (my.game._turnEndRetry <= 10) {
			my.game.turnTimer = setTimeout(my.turnEnd, 100);
			return;
		}
		// 최대 재시도 초과: loading 강제 해제 후 진행
		my.game.loading = false;
	}
	my.game._turnEndRetry = 0;
	my.game.loading = false;
	my.game.late = true;
	if (target) if (target.game) {
		if (my.opts.boom) {
			score = -target.game.score;
			target.game.score = 0;
		} else {
			score = Const.getPenalty(my.game.chain, target.game.score);
			target.game.score += score;
		}
	}
	clearTimeout(my.game.robotTimer);
	getAuto.call(my, my.game.char, my.game.subChar, 0).then(function (w) {
		// (버그 수정) getAuto는 비동기(DB 조회)입니다. 콜백이 실행될 때쯤에는
		// 방이 이미 interrupt()되거나 게임이 종료되어 있을 수 있습니다.
		// _rrt를 설정하기 전에 반드시 게임 상태를 재확인합니다.
		if (!my.gaming || !my.game.seq) return;
		my.byMaster('turnEnd', {
			ok: false,
			target: target ? target.id : null,
			score: score,
			hint: w
		}, true);
		my.game._rrt = setTimeout(my.roundReady, 3000);
	});
};
export const submit = async function (this: any, client: any, text: any) {
	var score: number, l: string, t: number;
	var my = this;
	var tv = (new Date()).getTime();
	var mgt = my.game.seq[my.game.turn];

	if (!mgt) return client.chat(text);
	if (mgt.robot) {
		if (client !== mgt) return client.chat(text);
	} else if (mgt != client.id) {
		return client.chat(text);
	}
	if (!my.game.char) return client.chat(text);
	if (my.game.loading) return;

	if (!isChainable.call(my, text)) return client.chat(text);

	var dupCount = 0;
	if (my.game.chain) {
		for (var i = 0; i < my.game.chain.length; i++) {
			if (my.game.chain[i] === text) dupCount++;
		}
	}

	if (my.opts.return) {
		if (dupCount >= 5) return client.publish('turnError', { code: 409, value: text }, true);
	} else if (dupCount > 0) {
		client.publish('turnError', { code: 409, value: text }, true);
		if (client.robot) my.readyRobot(client);
		return;
	}

	if (my.opts.dodoli) {
		if (text.length >= 2 && text.charAt(0) === text.charAt(text.length - 1)) {
			client.publish('turnError', { code: 413, value: text }, true);
			if (client.robot) my.readyRobot(client);
			return;
		}
	}

	l = my.rule.lang;
	my.game.loading = true;
	my.game._loadingAt = tv;

	function denied(code = 404) {
		if (my.game) my.game.loading = false;
		client.publish('turnError', { code: code, value: text }, true);
	}

	let $doc: any = await new Promise((resolve) => {
		my.getWordTable(l).findOne(['_id', text]).on((doc: any) => resolve(doc));
	});

	if (!my.game || !my.game.chain) {
		if (my.game) my.game.loading = false;
		return;
	}

	if (my.opts.symbol) {
		$doc = { mean: "", theme: "", type: "unknown", hit: 0, baby: 0 };
	} else if (my.opts.unknownword) {
		if (!/^[가-힣ㄱ-ㅎㅏ-ㅣ]+$/.test(text)) return denied(411);
		if ($doc) return denied(410);
		$doc = { mean: "", theme: "", type: "unknown", hit: 0, baby: 0 };
	} else if ($doc) {
		if (!my.opts.injeong && ($doc.flag & Const.KOR_FLAG.INJEONG)) return denied();
		if (my.opts.strict && (!$doc.type.match(Const.KOR_STRICT) || $doc.flag >= 4)) return denied(406);
		if (my.opts.loanword && ($doc.flag & Const.KOR_FLAG.LOANWORD)) return denied(405);
	} else {
		return denied();
	}

	var preChar = getChar.call(my, text);
	var preSubChar = getSubChar.call(my, preChar);
	var firstMove = my.game.chain.length < 1;

	if (my.opts.gentle && !my.opts.symbol) {
		const gentleList = await getAuto.call(my, preChar, preSubChar, 2);
		if (!gentleList || gentleList.length <= 7) {
			return denied(412);
		}
	}

	if (!my.opts.unknownword && !my.opts.symbol) {
		if (firstMove || my.opts.manner) {
			const hasNext = await getAuto.call(my, preChar, preSubChar, 1);
			if (!hasNext) {
				denied(firstMove ? 402 : 403);
				if (client.robot) my.readyRobot(client);
				return;
			}
		}
	}

	if (my.game) my.game.loading = false;
	if (!my.game || my.game.late || !my.game.chain || !my.game.dic) return;

	my.game.late = true;
	clearTimeout(my.game.turnTimer);
	t = tv - my.game.turnAt;
	var baseScore = 0;
	var missionBonus = 0;
	if (my.opts.return && dupCount > 0) {
		score = 0;
	} else {
		baseScore = my.getScore(text, t, true);
		score = my.getScore(text, t);
		missionBonus = (my.game.mission === true) ? score - baseScore : 0;
	}

	let nextList: any;
	if (firstMove || my.opts.manner || my.opts.gentle || my.opts.unknownword || my.opts.symbol) {
		nextList = [true];
	} else {
		nextList = await getAuto.call(my, preChar, preSubChar, 2);
	}

	if (!my.gaming || !my.game || !my.game.dic || !my.game.chain) return;
	var isAttack = Array.isArray(nextList) && nextList.length === 0;
	var isDefense = false;
	var defenseBonus = 0;

	if (my.game.pendingAttack) {
		isDefense = true;
		my.game.pendingAttack = false;
		if (my.opts.dfb) {
			defenseBonus = Math.round(score * 0.3);
			score += defenseBonus;
		}
	}
	my.game.pendingAttack = isAttack;

	my.game.dic[text] = (my.game.dic[text] || 0) + 1;
	my.game.chain.push(text);
	my.game.roundTime = Math.max(1, my.game.roundTime - t);
	my.game.char = preChar;
	my.game.subChar = preSubChar;
	client.game.score += score;
	client.game.bonus += missionBonus;
	client.publish('turnEnd', {
		ok: true,
		value: text,
		mean: $doc.mean,
		theme: $doc.theme,
		wc: $doc.type,
		score: score,
		bonus: missionBonus,
		baby: $doc.baby,
		isAttack: isAttack || undefined,
		isDefense: isDefense || undefined,
		defenseBonus: defenseBonus || undefined,
	}, true);
	if (my.game.mission === true || (my.opts.mission && my.opts.randommission)) {
		my.game.mission = getMission(my.rule.lang);
	}
	clearTimeout(my.game._turnT);
	my.game._turnT = setTimeout(function () {
		if (!my.game || !my.game.seq) {
			if (my.turnNext) my.turnNext();
			return;
		}
		if (my.opts.randomturn) {
			var len = my.game.seq.length;
			if (len > 0) {
				my.game.turn = Math.floor(Math.random() * len);
				my.turnStart();
				return;
			}
		}
		my.turnNext();
	}, my.game.turnTime / 6);
	if (!client.robot && !my.opts.unknownword && !my.opts.symbol) {
		client.invokeWordPiece(text, 1);
		my.getWordTable(l).update(['_id', text]).set(['hit', $doc.hit + 1]).on();
	}
};

function isChainable(this: any, text: string) {
	var my = this;
	var type = Const.GAME_TYPE[my.mode];
	var char = my.game.char, subChar = my.game.subChar;
	var l: number;

	if (!text) return false;

	if (my.opts.symbol) {
		var textArr = Array.from(text);
		var charArr = Array.from(char || "");
		var subArr = subChar ? Array.from(subChar) : null;
		l = charArr.length;

		if (textArr.length <= l) return false;
		if (my.game.wordLength && textArr.length != my.game.wordLength) return false;
		if (type == "KAP" || type == "KAT") {
			var last = textArr[textArr.length - 1];
			return (last === charArr[charArr.length - 1]) || Boolean(subArr && last === subArr[subArr.length - 1]);
		}
		switch (l) {
			case 1: return (textArr[0] === charArr[0]) || Boolean(subArr && textArr[0] === subArr[0]);
			case 2: return textArr.slice(0, 2).join('') === char;
			case 3: return (textArr.slice(0, 3).join('') === char) || (textArr.slice(0, 2).join('') === charArr.slice(1).join(''));
			default: return false;
		}
	}

	l = char.length;
	if (text.length <= l) return false;
	if (my.game.wordLength && text.length != my.game.wordLength) return false;
	if (type == "KAP" || type == "KAT") return (text.slice(-1) == char) || (text.slice(-1) == subChar);
	switch (l) {
		case 1: return (text[0] == char) || (text[0] == subChar);
		case 2: return (text.substr(0, 2) == char);
		case 3: return (text.substr(0, 3) == char) || (text.substr(0, 2) == char.slice(1));
		default: return false;
	}
}
export const getScore = function (text, delay, ignoreMission) {
	var my = this;
	var tr = 1 - delay / my.game.turnTime;
	var score, arr;

	if (!text || !my.game.chain || !my.game.dic) return 0;
	score = Const.getPreScore(text, my.game.chain, tr);

	if (my.game.dic[text]) score *= 15 / (my.game.dic[text] + 15);
	if (!ignoreMission) if (arr = text.match(new RegExp(my.game.mission, "g"))) {
		score += score * 0.5 * arr.length;
		my.game.mission = true;
	}
	return Math.round(score);
};
// 기호 모드에서 봇이 쓸 수 있는 "모든 기호" 목록.
// 직접 나열하지 않고 유니코드 기호/문장부호/이모지 영역을 훑어서 만들며,
// 항목은 모두 코드포인트 1개짜리입니다(이모지 변형 선택자 등으로 길이 계산이 어긋나지 않도록).
var SYMBOL_POOL = (function () {
	var ranges = [
		[0x21, 0x7E],       // ASCII (아래 정규식으로 글자/숫자는 제외)
		[0xA1, 0xBF], [0xD7, 0xD7], [0xF7, 0xF7], // Latin-1 기호
		[0x2010, 0x2027], [0x2030, 0x205E],       // 일반 문장부호
		[0x20A0, 0x20C0],                         // 통화 기호
		[0x2100, 0x214F],                         // 글자형 기호
		[0x2190, 0x23FF],                         // 화살표, 수학 연산자, 기술 기호
		[0x2460, 0x24FF],                         // 둘러싼 숫자/글자
		[0x2500, 0x27BF],                         // 박스, 도형, 기타 기호, 딩뱃
		[0x27C0, 0x27EF], [0x27F0, 0x2BFF],       // 보충 화살표/수학 기호, 기타 기호
		[0x3001, 0x303F],                         // CJK 기호와 문장부호
		[0x3200, 0x33FF],                         // 둘러싼 CJK / 호환 기호
		[0xFF01, 0xFF65],                         // 전각 기호
		[0x1F000, 0x1FAFF]                        // 마작·카드·이모지 등
	];
	var pool = [];
	var re = /[\p{S}\p{P}\p{Extended_Pictographic}]/u;
	var i, c, ch;

	for (i = 0; i < ranges.length; i++) {
		for (c = ranges[i][0]; c <= ranges[i][1]; c++) {
			ch = String.fromCodePoint(c);
			if (re.test(ch)) pool.push(ch);
		}
	}
	return pool;
})();
export const readyRobot = function (robot) {
	var my = this;
	var level = robot.level;
	var delay = ROBOT_START_DELAY[level];
	var ended = {};
	var w, text, i;
	var lmax;
	var isRev = (Const.GAME_TYPE[my.mode] == "KAP" || Const.GAME_TYPE[my.mode] == "KAT");
	if (my.opts.symbol) {
		const LEN_LIMITS = [2, 3, 4, 6, 8, 12];
		var symLoopCount;
		if (my.game.wordLength) {
			symLoopCount = my.game.wordLength - 1;
		} else {
			symLoopCount = Math.floor(Math.random() * (LEN_LIMITS[level] || 12)) + 1;
		}

		function makeRandomSymbolBody() {
			var arr = [];

			for (var k = 0; k < symLoopCount; k++) {
				arr.push(SYMBOL_POOL[Math.floor(Math.random() * SYMBOL_POOL.length)]);
			}
			return arr.join('');
		}
		function doSymbolTurn(bodyStr) {
			if (!my.gaming || !my.game.seq || my.game.late || my.game.seq[my.game.turn] !== robot) return;
			if (isRev) text = bodyStr + my.game.char;
			else text = my.game.char + bodyStr;

			robot._done.push(text);
			const DELAYS = [3000, 2000, 1500, 700, 100, 0];
			clearTimeout(my.game.robotTimer);
			my.game.robotTimer = setTimeout(my.turnRobot, DELAYS[level], robot, text);
		}
		doSymbolTurn(makeRandomSymbolBody());
		return;
	}
	if (my.opts.unknownword) {
		const LEN_LIMITS = [4, 7, 10, 15, 20, 50];
		var maxLen = LEN_LIMITS[level] || 50;
		var loopCount;

		if (my.game.wordLength) {
			loopCount = my.game.wordLength - 1;
		} else {
			var randomLen = Math.floor(Math.random() * (maxLen - 2)) + 3;
			if (level >= 5) {
				randomLen = Math.floor(Math.random() * 10) + 40;
			}
			loopCount = randomLen - 1;
		}

		function makeRandomBody() {
			var b = "";
			for (var k = 0; k < loopCount; k++) {
				b += String.fromCharCode(0xAC00 + Math.floor(Math.random() * 11172));
			}
			return b;
		}

		function doTurn(bodyStr) {
			if (!my.gaming || !my.game.seq || my.game.late || my.game.seq[my.game.turn] !== robot) return;
			if (isRev) text = bodyStr + my.game.char;
			else text = my.game.char + bodyStr;

			robot._done.push(text);
			const DELAYS = [3000, 2000, 1500, 700, 100, 0];
			clearTimeout(my.game.robotTimer);
			my.game.robotTimer = setTimeout(my.turnRobot, DELAYS[level], robot, text);
		}

		if (my.game.mission && typeof my.game.mission === 'string') {
			var missionBody = "";
			for (var k = 0; k < loopCount; k++) missionBody += my.game.mission;

			var tempText;
			if (isRev) tempText = missionBody + my.game.char;
			else tempText = my.game.char + missionBody;

			if (my.game.chain && my.game.chain.includes(tempText)) {
				doTurn(makeRandomBody());
			} else {
				my.getWordTable().findOne(['_id', tempText]).on(function (doc) {
					if (doc) {
						doTurn(makeRandomBody());
					} else {
						doTurn(missionBody);
					}
				});
			}
		} else {
			doTurn(makeRandomBody());
		}
		return;
	}
	getAuto.call(my, my.game.char, my.game.subChar, 2).then(function (list) {
		// (버그 수정) 비동기 DB 조회 완료 후 게임이 이미 종료/중단되었을 수 있으므로 재확인합니다.
		if (!my.gaming || !my.game.seq || my.game.late || my.game.seq[my.game.turn] !== robot) return;
		if (!list.length) {
			// 이을 수 있는 단어가 아예 없는 경우: 턴을 멈추지 말고 바로 포기(T.T) 처리
			denied();
			return;
		}
		list.sort(function (a, b) { return b.hit - a.hit; });

		if (ROBOT_HIT_LIMIT[level] > list[0].hit) {
			denied();
			return;
		}

		// (예전에는 "level >= 3 && !robot._done.length" 조건 때문에
		//  0~2단계 봇은 후보 단어가 있어도 아무것도 하지 않고 멈춰버렸고,
		//  재시도(robot._done.length > 0) 상황에서도 모든 레벨이 멈춰버리는 버그가 있었습니다.
		//  아래부터는 레벨/재시도 여부와 관계없이 항상 단어를 고릅니다.)
		if (my.opts.manner || my.opts.gentle) {
			if (level >= 5) {
				list.sort(function (a, b) { return b._id.length - a._id.length; });
			} else {
				list.sort(function (a, b) { return Math.random() - 0.5; });
			}
			pickList(list);
		} else {
			if (level >= 5 || Math.random() < 0.5) {
				list.sort(function (a, b) { return b._id.length - a._id.length; });
			}

			if (list[0]._id.length < 8 && my.game.turnTime >= 2300) {
				for (i in list) {
					w = list[i]._id.charAt(isRev ? 0 : (list[i]._id.length - 1));
					if (!ended.hasOwnProperty(w)) ended[w] = [];
					ended[w].push(list[i]);
				}
				getWishList(Object.keys(ended).slice(0, 10)).then(function (key) {
					// (버그 수정) getWishList도 비동기이므로 완료 후 게임 상태를 재확인합니다.
					if (!my.gaming || !my.game.seq || my.game.late || my.game.seq[my.game.turn] !== robot) return;
					var v = ended[key];

					if (!v) denied();
					else pickList(v);
				});
			} else {
				pickList(list);
			}
		}
	});

	function denied(code?) {
		text = isRev ? `T.T ...${my.game.char}` : `${my.game.char}... T.T`;
		after();
	}
	function pickList(list) {
		if (list) do {
			if (!(w = list.shift())) {
				break;
			}
		} while (
			w._id.length > ROBOT_LENGTH_LIMIT[level] ||
			robot._done.includes(w._id) ||
			(my.game.chain && my.game.chain.indexOf(w._id) != -1) ||
			(my.opts.manner && w._id.length < 2)
		);
		if (w) {
			text = w._id;
			delay += 500 * ROBOT_THINK_COEF[level] * Math.random() / Math.log(1.1 + w.hit);
			after();
		} else {
			denied();
		}
	}
	function after() {
		if (!my.gaming || !my.game.seq || my.game.late || my.game.seq[my.game.turn] !== robot) return;
		delay += text.length * ROBOT_TYPE_COEF[level];
		robot._done.push(text);
		clearTimeout(my.game.robotTimer);
		my.game.robotTimer = setTimeout(my.turnRobot, delay, robot, text);
	}
	function getWishList(list) {
		var R = new Lizard.Tail();
		var wz = [];
		var res;

		for (i in list) wz.push(getWish(list[i]));
		Lizard.all(wz).then(function ($res) {
			if (!my.game.chain) return;
			$res.sort(function (a, b) { return a.length - b.length; });

			if (my.opts.manner || !my.game.chain.length) {
				while (res = $res.shift()) if (res.length) break;
			} else res = $res.shift();
			R.go(res ? res.char : null);
		});
		return R;
	}
	function getWish(char) {
		var R = new Lizard.Tail();
		var escChar = String(char).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		var cacheKey = (isRev ? "R:" : "F:") + escChar;

		if (my.game && my.game._wishCache && my.game._wishCache.hasOwnProperty(cacheKey)) {
			R.go({ char: char, length: my.game._wishCache[cacheKey] });
			return R;
		}

		my.getWordTable().find(['_id', new RegExp(isRev ? `.${escChar}$` : `^${escChar}.`)]).limit(['_id', true]).limit(10).on(function ($res) {
			var len = $res ? $res.length : 0;
			if (my.game) {
				if (!my.game._wishCache) my.game._wishCache = {};
				my.game._wishCache[cacheKey] = len;
			}
			R.go({ char: char, length: len });
		});
		return R;
	}
};
function getAuto(char, subc, type) {
	/* type
		0 ������ �ܾ� �ϳ�
		1 ���� ����
		2 �ܾ� ���
		3 �̋� ���� ���
	*/
	var my = this;
	var R = new Lizard.Tail();
	var gameType = Const.GAME_TYPE[my.mode];
	if (gameType === "KMH") gameType = "KSH";
	var adv, adc;
	var key = gameType + "_" + keyByOptions(my.opts);
	var MAN = DB.kkutu_manner[my.rule.lang];

	// (버그 수정) 기호 모드에서는 이어야 할 글자가 ( [ \ * + ? 같은 정규식 특수문자일 수 있습니다.
	// 이를 그대로 RegExp에 넣으면 "Unterminated group" 등의 예외가 나서 턴 처리가 멈추거나
	// 한방 판정이 엉뚱하게 나옵니다. 글자 단위로 이스케이프해서 넣습니다.
	var escRe = function (s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
	adc = escRe(char) + (subc ? ("|" + escRe(subc)) : "");
	switch (gameType) {
		case 'EKT':
		case 'KKK':
			adv = `^(${adc})..`;
			break;
		case 'KSH':
		case 'KRH':
			adv = `^(${adc}).`;
			break;
		case 'ESH':
			adv = `^(${adc})...`;
			break;
		case 'KKT':
			adv = `^(${adc}).{${my.game.wordLength - 1}}$`;
			break;
		case 'KAT':
			adv = `^.{${my.game.wordLength - 1}}(${adc})$`;
			break;
		case 'KAP':
			adv = `.(${adc})$`;
			break;
	}
	if (!char) {
		console.log(`Undefined char detected! key=${key} type=${type} adc=${adc}`);
	}
	produce();

	function produce() {
		var aqs: any[] = [['_id', new RegExp(adv)]];
		var aft;
		var lst;

		// if (!my.opts.injeong) aqs.push(['flag', { '$nand': Const.KOR_FLAG.INJEONG }]);

		if (my.rule.lang == "ko") {
			/* if (my.opts.loanword) aqs.push(['flag', { '$nand': Const.KOR_FLAG.LOANWORD }]);
			if (my.opts.strict) aqs.push(['type', Const.KOR_STRICT], ['flag', { $lte: 3 }]);
			else if (!my.opts.moreword) aqs.push(['type', Const.KOR_GROUP]); */
		} else {
			// aqs.push(['_id', Const.ENG_ID]);
		}
		switch (type) {
			case 0:
			default:
				aft = function ($md) {
					R.go($md[Math.floor(Math.random() * $md.length)]);
				};
				break;
			case 1:
				aft = function ($md) {
					R.go($md.length ? true : false);
				};
				break;
			case 2:
				aft = function ($md) {
					R.go($md);
				};
				break;
		}

		// (버그 수정) type 1(존재 여부 확인)일 때 DB 조회 자체를 1개로 제한(limit(1))하면,
		// 마침 그 1개가 이미 이 라운드에서 사용된 단어일 경우 아래의 chain 필터에서 걸러져
		// filteredList가 0개가 되어버려 "이을 단어가 없다"고 잘못 판정되는 버그가 있었습니다.
		// (실제로는 사용되지 않은 다른 단어가 많이 남아있어도 발생) 이로 인해 한방 단어가 아닌
		// 단어가 한방 단어(코드 402/403)로 잘못 판정되는 현상이 있었습니다.
		// type 0/2와 동일하게 넉넉히 가져온 뒤, 그 안에서 필터링을 거쳐 존재 여부를 판단하도록 수정합니다.
		function filterAndResolve($md) {
			var filteredList = $md || [];
			if (my.game.chain) {
				if (Array.isArray(my.game.chain)) {
					filteredList = filteredList.filter(function (item) { return !my.game.chain.includes(item._id); });
				} else if (typeof my.game.chain === 'object') {
					var chainArray = Object.keys(my.game.chain).length > 0 && Array.isArray(Object.values(my.game.chain)[0])
						? (my.game.chain[my.rule.lang] || []).concat.apply([], Object.values(my.game.chain))
						: [];
					filteredList = filteredList.filter(function (item) { return chainArray.indexOf(item._id) === -1; });
				}
			}
			if (my.opts.dodoli) {
				filteredList = filteredList.filter(function (item) {
					var w = item._id;
					return w.length < 2 || w.charAt(0) !== w.charAt(w.length - 1);
				});
			}
			if (my.opts.manner) {
				filteredList = filteredList.filter(function (item) {
					return item._id.length >= 2;
				});
			}
			// 어인정 모드가 꺼져 있으면 봇(및 한방 판정)에서 어인정 단어를 제외합니다.
			if (my.rule.lang == "ko" && !my.opts.injeong) {
				filteredList = filteredList.filter(function (item) {
					return !Const.isInjeongDoc(item);
				});
			}

			aft(type === 2 ? filteredList.slice() : filteredList);
		}

		if (my.game && my.game._autoCache && my.game._autoCache.hasOwnProperty(adv)) {
			filterAndResolve(my.game._autoCache[adv]);
			return;
		}

		my.getWordTable().find(...aqs).limit(['hit', true], ['flag', true], ['type', true]).limit(1000).on(function ($md) {
			if (my.game) {
				if (!my.game._autoCache) my.game._autoCache = {};
				my.game._autoCache[adv] = $md || [];
			}
			filterAndResolve($md);
		});
	}
	return R;
}
function keyByOptions(opts) {
	var arr = [];

	if (opts.moreword) arr.push('M');
	if (opts.injeong) arr.push('X');
	if (opts.loanword) arr.push('L');
	if (opts.strict) arr.push('S');
	return arr.join('');
}
function getChar(text) {
	var my = this;

	if (my.opts.symbol) {
		var arr = Array.from(text);

		switch (Const.GAME_TYPE[my.mode]) {
			case 'EKT': return arr.slice(-3).join('');
			case 'KKK': return arr.slice(-2).join('');
			case 'ESH':
			case 'KKT':
			case 'KSH': return arr.slice(-1).join('');
			case 'KAT':
			case 'KAP': return arr[0];
			case 'KMH':
				return (arr.length % 2)
					? arr[(arr.length - 1) / 2]
					: arr[((arr.length - 1) / 2) + (Math.random() < 0.5 ? 0.5 : -0.5)];
			case 'KRH': return arr[Math.floor(Math.random() * arr.length)];
		}
		return;
	}

	switch (Const.GAME_TYPE[my.mode]) {
		case 'EKT': return text.slice(text.length - 3);
		case 'KKK': return text.slice(text.length - 2);
		case 'ESH':
		case 'KKT':
		case 'KSH': return text.slice(-1);
		case 'KAT':
		case 'KAP': return text.charAt(0);
		case 'KMH': return (text.length % 2) ? text.charAt((text.length - 1) / 2) : text.charAt(((text.length - 1) / 2) + (Math.random() < 0.5 ? 0.5 : -0.5));
		case 'KRH': return text.charAt(Math.floor(Math.random() * text.length));
	}
}
function getSubChar(char) {
	var my = this;
	var r;

	switch (Const.GAME_TYPE[my.mode]) {
		case "EKT":
		case "KMT":
			if (char.length > 2) r = char.slice(1);
			break;
		case "KKT": case "KSH": case "KAP": case "KMH": case "KRH": case "KAT":
			if (!my.opts.dueum) {
				r = Const.applyKoreanDueum(char);
			}
			break;
		case "ESH": default:
			break;
	}
	return r;
}
