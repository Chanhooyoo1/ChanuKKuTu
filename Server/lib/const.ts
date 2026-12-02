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

import { libPath } from "./sub/paths";
const GLOBAL: Record<string, any> = require(libPath("sub/global.json"));

export const KKUTU_MAX: number = 50;
export const MAIN_PORTS: number[] = GLOBAL.MAIN_PORTS;
export const TEST_PORT: number = 4040;
export const SPAM_CLEAR_DELAY: number = 1600;
export const SPAM_ADD_DELAY: number = 750;
export const SPAM_LIMIT: number = 7;
export const BLOCKED_LENGTH: number = 10000;
export const KICK_BY_SPAM: number = 9;
export const MAX_OBSERVER: number = 4;
export const TESTER: string[] = GLOBAL.ADMIN.concat([""]);
export const IS_SECURED: boolean = GLOBAL.IS_SECURED;
export const SSL_OPTIONS: any = GLOBAL.SSL_OPTIONS;

export interface IOption {
    name: string;
}
export const OPTIONS: Record<string, IOption> = {
    'man': { name: "Manner" },
    'gte': { name: "Gentle" },
    'ext': { name: "Injeong" },
	'mis': { name: "Mission" }, // 미션
	'rdm': { name: "Randommission" }, // 랜덤미션
	'loa': { name: "Loanword" }, // 우리말
	'prv': { name: "Proverb" }, // 속담
	'str': { name: "Strict" }, // 깐깐
	'k32': { name: "Sami" }, // 3232
	'no2': { name: "No2" }, // 2글자 금지
	'sht': { name: "Short" }, // 짧음
	'rtn': { name: "Return" }, // 리턴
	'rdt': { name: "Randomturn" }, // 랜덤턴
	'unw': { name: "Unknownword" }, // 언노운워드
	'sym': { name: "Symbol" }, // 기호/이모지
	'bom': { name: "Boom" }, // 폭탄
	'rvs': { name: "Reverse" }, // 리버스
	'wpk': { name: "Wordpick" }, // 워드픽
	'ulm': { name: "Unlimited" }, // 무제한
	'due': { name: "Dueum" }, // 두음법칙 금지
	'thw': { name: "Threeword" }, // 3글자
	'ddl': { name: "Dodoli" }, // 도돌이 금지
	'fre': { name: "Free" }, // 자유
	// 'mwd': { name: "Moreword" }, // 특수 단어 허용
	'nht': { name: "Nohint" }, // 힌트 없음
	'hrd': { name: "Hard" }, // 어려움
	'spc': { name: "Spectator" }, // 관전 불가
	'apm': { name: "Apmal" }, // 앞말잇기
	'dfb': { name: "Defensebonus" } // 디펜스 보너스: 공격 받은 다음 턴에 성공하면 추가 점수
};
export const MOREMI_PART: string[] = ['back', 'eye', 'mouth', 'shoes', 'clothes', 'head', 'lhand', 'rhand', 'front'];
export const CATEGORIES: string[] = ["all", "spec", "skin", "badge", "head", "eye", "mouth", "clothes", "hs", "back"];
export const AVAIL_EQUIP: string[] = [
    "NIK", "BDG1", "BDG2", "BDG3", "BDG4",
    "Mhead", "Meye", "Mmouth", "Mhand", "Mclothes", "Mshoes", "Mback", "Mfront", "Mskin"
];

export const GROUPS: Record<string, string[]> = {
    'spec': ["PIX", "PIY", "PIZ", "CNS"],
    'skin': ["NIK", "Mskin"],
    'badge': ["BDG1", "BDG2", "BDG3", "BDG4"],
    'head': ["Mhead"],
    'eye': ["Meye"],
    'mouth': ["Mmouth"],
    'clothes': ["Mclothes"],
    'hs': ["Mhand", "Mshoes"],
    'back': ["Mback", "Mfront"]
};

export interface IRule {
    lang: string;
    rule: string;
    opts: string[];
    time: number;
    ai: boolean;
    big: boolean;
    ewq: boolean;
    _back?: boolean;
}

export const RULE: Record<string, IRule> = {
	/*
		유형: { lang: 언어,
			rule: 이름,
			opts: [ 추가 규칙 ],
			time: 시간 상수,
			ai: AI 가능?,
			big: 큰 화면?,
			ewq: 현재 턴 나가면 라운드 종료?
		}
	*/
	'KKT': { // 쿵쿵따
		lang: "ko",
		rule: "Classic",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc", "dfb"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KSH': { // 끝말잇기
		lang: "ko",
		rule: "Classic",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc", "dfb"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'CSQ': { // 자음퀴즈
		lang: "ko",
		rule: "Jaqwi",
		opts: ["ijp", "ext", "ulm", "nht", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: false
	},
	'KCW': { // 십자말풀이
		lang: "ko",
		rule: "Crossword",
		opts: ["spc"],
		time: 2,
		ai: true,
		big: true,
		ewq: false
	},
	'KTY': { // 타자대결
		lang: "ko",
		rule: "Typing",
		opts: ["prv", "ulm", "spc"],
		time: 1,
		ai: false,
		big: false,
		ewq: false
	},
	'KAP': { // 앞말잇기
		lang: "ko",
		rule: "Classic",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc"],
		time: 1,
		ai: true,
		big: false,
		_back: true,
		ewq: true
	},
	'HUN': { // 훈민정음
		lang: "ko",
		rule: "Hunmin",
		opts: ["ext", "mis", "rdm", "loa", "str", "rdt", "thw", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KDA': { // 단어대결
		lang: "ko",
		rule: "Daneo",
		opts: ["ijp", "ext", "mis", "rdm", "rdt", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KSS': { // 솎솎
		lang: "ko",
		rule: "Sock",
		opts: ["no2", "wpk", "spc"],
		time: 1,
		ai: false,
		big: true,
		ewq: false
	},
	'KMH': { // 가운뎃말잇기
		lang: "ko",
		rule: "Classic",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: false
	},
	'KKK': { // 끄투
		lang: "ko",
		rule: "Classic",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: false
	},
	'MOQ': { // 모음퀴즈
		lang: "ko",
		rule: "Moqwi",
		opts: ["ijp", "ext", "ulm", "nht", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: false
	},
	'ALL': { // 전체
		lang: "ko",
		rule: "All",
		opts: ["mis", "rdm", "rdt", "fre", "spc", "sym"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KTT': { // 주제타자대결
		lang: "ko",
		rule: "Typing",
		opts: ["ijp", "ext", "ulm", "spc"],
		time: 1,
		ai: false,
		big: false,
		ewq: false
	},
	'KRH': { // 랜덤잇기
		lang: "ko",
		rule: "Classic",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KAT': { // 앞말쿵쿵따
		lang: "ko",
		rule: "Classic",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	/*'KSQ': { // 스피드퀴즈
		lang: "ko",
		rule: "Speedquiz",
		opts: ["nht", "hrd", "sqj", "spc"],
		time: 0.3,
		ai: true,
		big: false,
		ewq: false
	},*/
	'KSQ': { // 스피드퀴즈
		lang: "ko",
		rule: "Speedquiz",
		opts: ["nht", "hrd", "sqj", "spc"],
		time: 0.3,
		ai: true,
		big: false,
		ewq: false
	},
	'KPQ': { // 그림퀴즈
		lang: "ko",
		rule: "PictureQuiz",
		opts: ["ijp", "ext", "spc"],
		time: 2,
		ai: false,
		big: true,
		ewq: true
	},
	'SCR': { // 단어맞추기
		lang: "ko",
		rule: "Scramble",
		opts: ["ijp", "ext", "ulm", "nht", "spc"],
		time: 1,
		ai: true,
		big: false,
		ewq: false
	},
	'KSW': { // 워드스택
		lang: "ko",
		rule: "Wordstack",
		opts: ["man", "gte", "ext", "mis", "rdm", "loa", "str", "rdt", "unw", "sym", "due", "mwd", "spc", "apm"],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	}
};
export const getPreScore = (text: string | null | undefined, chain: string[] | null | undefined, tr: number): number => {
    return 2 * (Math.pow(5 + 7 * (text || "").length, 0.74) + 0.88 * (chain || []).length) * (0.5 + 0.5 * tr) * 4.5;
};

export const getPenalty = (chain: string[] | null | undefined, score: number): number => {
    return -1 * Math.round(Math.min(10 + (chain || []).length * 2.1 + score * 0.07, score));
};

// RULE 상수가 이전에 선언되어 있어야 합니다.
export const GAME_TYPE: string[] = Object.keys(RULE); 

export const EXAMPLE_TITLE: Record<string, string> = {
    'ko': "가나다라마바사아자차",
    'en': "abcdefghij"
};

export const INIT_SOUNDS: string[] = ["ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

export const INIT_VOWELS: string[] = ["ㅏ", "ㅐ", "ㅑ", "ㅒ", "ㅓ", "ㅔ", "ㅕ", "ㅖ", "ㅗ", "ㅘ", "ㅙ", "ㅚ", "ㅛ", "ㅜ", "ㅝ", "ㅞ", "ㅟ", "ㅠ", "ㅡ", "ㅢ", "ㅣ"];

export const MISSION_ko: string[] = ["가", "나", "다", "라", "마", "바", "사", "아", "자", "차", "카", "타", "파", "하"];

export const MISSION_en: string[] = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z"];
// 영어 코드 어인정 테마 — 단어 수와 무관하게 전체 유지
export const KO_INJEONG: string[] = [
    "ANC", "APP", "BCT", "BDG", "BGP", "BLA", "BOJ", "BRS", "CAR",
    "CKR", "COF", "CRC", "CYP", "DGM", "DOT", "DRM", "DTF", "ELW",
    "ESB", "ETP", "ETR", "GSI", "HOS", "HSR", "HSS", "IDI", "IMS",
    "JAN", "JLN", "JOB", "KAD", "KHI", "KKO", "KMU", "KOT", "KPI",
    "KPO", "KRP", "KSC", "KTF", "KTR", "KTV", "LOL", "LVL", "MAP",
    "MED", "MIN", "MMB", "MOV", "MST", "NAC", "NCH", "NEX", "NFX",
    "NVP", "OVW", "PJS", "POK", "RAG", "SMC", "SPM", "STA", "THP",
    "UNC", "VAL", "VOC", "WET", "WOW", "YGO", "ZEL",
    "OIM", "NSK", "DRR", "MMM", "MRN", "MKK", "MNG", "YRY", "KGR",
    "KRR", "FRC", "HAI", "HDC", "KMV", "MCJ", "MOB", "HYK", "HRH",
    "OIJ", "WMV", "CRT", "KPT"
];

export const KO_THEME: string[] = [
    "10",  "30",  "50",  "60",  "80",  "90",
    "100", "120", "140", "150", "160", "170",
    "190", "210", "220", "230", "240", "260", "270",
    "280", "310", "320", "350", "360",
    "380", "410", "420", "430", "440", "450",
    "460", "470", "490", "530"
];

export const IJP_EXCEPT: string[] = [
    "WOW", "PCR"
];

export const EN_INJEONG: string[] = [
    "LOL", "GTD"
];

export const EN_THEME: string[] = [];

export const KO_IJP: string[] = KO_INJEONG.concat(KO_THEME).filter((item: string) => !IJP_EXCEPT.includes(item));
export const EN_IJP: string[] = EN_INJEONG.concat(EN_THEME).filter((item: string) => !IJP_EXCEPT.includes(item));
export const REGION = {
    'en': "en",
    'ko': "kr"
};

export const KOR_STRICT = /(^|,)(1|INJEONG)($|,)/;

// (버그 수정) 이 목록이 실제 DB의 kkutu_ko.type 값과 안 맞아서(예: "5"=70,995개,
// "6"=22,254개 단어가 통째로 빠져있었음) 라운드 시작 단어(제목) 후보군이
// 실제보다 훨씬 좁게 잡히던 문제가 있었습니다. 현재 DB에 실제로 쓰이는
// type 코드를 모두 포함하도록 갱신합니다. (근거 없는 "416" 같은 이상치 데이터는 제외)
export const KOR_GROUP = new RegExp("(,|^)(" + [
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
    "10", "11", "12", "13", "14", "15", "16", "17", "18", "19",
    "20", "21", "22", "23", "24", "25", "26",
    "INJEONG"
].join("|") + ")($|,)");
export const ENG_ID = /^[a-z]+$/i;
export const KOR_FLAG = {
    LOANWORD: 1,
    INJEONG: 2,
    SPACED: 4,
    SATURI: 8,
    OLD: 16,
    MUNHWA: 32
};

export interface IDoc {
    flag: number;
    type?: string;
}

export const isInjeongDoc = (doc?: IDoc): boolean => {
    if (!doc) return false;
    if ((doc.flag & KOR_FLAG.INJEONG) !== 0) return true;
    return typeof doc.type === "string" && /(^|,)INJEONG($|,)/.test(doc.type);
};

export const WP_REWARD = (): number => {
    return 10 + Math.floor(Math.random() * 91);
};

export const getRule = (mode: number): IRule => {
    return RULE[GAME_TYPE[mode]];
};

export const SPEEDQUIZ_TOPIC: string[] = [
    "CPT", "LAN", "ENG", "PTE", "CNC", "CTR"
];

export const RIEUL_TO_NIEUN: number[] = [4449, 4450, 4457, 4460, 4462, 4467];
export const RIEUL_TO_IEUNG: number[] = [4451, 4455, 4456, 4461, 4466, 4469];
export const NIEUN_TO_IEUNG: number[] = [4455, 4461, 4466, 4469];

export const ROBOT_START_DELAY: number[] = [1200, 800, 400, 200, 50, 0];
export const ROBOT_TYPE_COEF: number[] = [1250, 750, 500, 250, 100, 0];
export const ROBOT_THINK_COEF: number[] = [4, 2, 1, 0, 0, 0];
export const ROBOT_HIT_LIMIT: number[] = [8, 4, 2, 1, 0, 0];
export const ROBOT_LENGTH_LIMIT: number[] = [3, 4, 9, 15, 20, 99];
export const ROBOT_CATCH_RATE: number[] = [0.05, 0.1, 0.3, 0.5, 0.7, 1];
export const ROBOT_QUIZ_TYPE_COEF: number[] = [2000, 1200, 800, 300, 100, 0];

export function applyKoreanDueum(char: string): string | undefined {
    if (!char) return undefined;
    const c = char.charCodeAt(0);
    const k = c - 0xAC00;
    if (k < 0 || k > 11171) return undefined;
    const ca = [Math.floor(k / 28 / 21), Math.floor(k / 28) % 21, k % 28];
    const cb = [ca[0] + 0x1100, ca[1] + 0x1161, ca[2] + 0x11A7];
    let cc = false;
    if (cb[0] === 4357) {
        cc = true;
        if (RIEUL_TO_NIEUN.includes(cb[1])) cb[0] = 4354;
        else if (RIEUL_TO_IEUNG.includes(cb[1])) cb[0] = 4363;
        else cc = false;
    } else if (cb[0] === 4354) {
        if (NIEUN_TO_IEUNG.indexOf(cb[1]) !== -1) {
            cb[0] = 4363;
            cc = true;
        }
    }
    if (cc) {
        cb[0] -= 0x1100;
        cb[1] -= 0x1161;
        cb[2] -= 0x11A7;
        return String.fromCharCode(((cb[0] * 21) + cb[1]) * 28 + cb[2] + 0xAC00);
    }
    return undefined;
}

export function getConsonants(word: string, lucky?: number): string {
    let R = "";
    const len = word.length;
    let c: number;
    const rv: number[] = [];

    lucky = Math.min(len, lucky || 0);
    while (lucky > 0) {
        c = Math.floor(Math.random() * len);
        if (rv.includes(c)) continue;
        rv.push(c);
        lucky--;
    }
    for (let i = 0; i < len; i++) {
        c = word.charCodeAt(i) - 44032;

        if (c < 0 || rv.includes(i)) {
            R += word.charAt(i);
            continue;
        } else {
            c = Math.floor(c / 588);
            R += INIT_SOUNDS[c] || "?";
        }
    }
    return R;
}

export function getVowels(word: string, lucky?: number): string {
    let R = "";
    const len = word.length;
    let c: number;
    const rv: number[] = [];

    lucky = Math.min(len, lucky || 0);
    while (lucky > 0) {
        c = Math.floor(Math.random() * len);
        if (rv.includes(c)) continue;
        rv.push(c);
        lucky--;
    }
    for (let i = 0; i < len; i++) {
        c = word.charCodeAt(i) - 44032;

        if (c < 0 || rv.includes(i)) {
            R += word.charAt(i);
            continue;
        } else {
            c = Math.floor((c % (21 * 28)) / 28);
            R += INIT_VOWELS[c] || "?";
        }
    }
    return R;
}

export function getMission(lang: string): string {
    const arr = (lang === "ko") ? MISSION_ko : MISSION_en;
    if (!arr || !arr.length) return "-";
    return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle<T = any>(arr: T[] | Record<string, T>): T[] {
    const r: T[] = Array.isArray(arr) ? arr.slice() : Object.values(arr || {});
    for (let i = r.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = r[i];
        r[i] = r[j];
        r[j] = temp;
    }
    return r;
}

export function obtainBoxItem($user: any, key: string, value: number, term?: number, addValue?: boolean): void {
    const now = Math.round(Date.now() * 0.001);
    if (!$user.box) $user.box = {};

    if (term) {
        if ($user.box[key]) {
            if (typeof $user.box[key] === 'object') {
                if (addValue) $user.box[key].value += value;
                else $user.box[key].expire += term;
            } else {
                $user.box[key] = { value: $user.box[key] + value, expire: addValue ? term : (now + term) };
            }
        } else {
            $user.box[key] = { value: value, expire: addValue ? term : (now + term) };
        }
    } else {
        if ($user.box[key] && typeof $user.box[key] === 'object') {
            $user.box[key].value = ($user.box[key].value || 0) + value;
        } else {
            $user.box[key] = ($user.box[key] || 0) + value;
        }
    }
}

export function consumeBoxItem($user: any, key: string, value: number, force?: boolean): void {
    if (!$user.box) return;
    const bd = $user.box[key];
    if (!bd) return;

    if (typeof bd === 'object' && bd.value !== undefined) {
        if ((bd.value -= value) <= 0) {
            if (force || !bd.expire) delete $user.box[key];
        }
    } else {
        if (($user.box[key] -= value) <= 0) delete $user.box[key];
    }
}
