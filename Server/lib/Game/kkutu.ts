/** 
  /■■■  /■                                     /■   /■ /■   /■        /■■■■       
 /■__  ■| ■                                    | ■  /■/| ■  /■/       |__  ■__/       
| ■  \__/| ▮■■■   /■■■  /▮■■■  /■   /■| ■ /■/ | ■ /■/  /■   /■| ■ /■   /■
| ■      | ■__  ■ |____  ■| ■__  ■| ■  | ■| ▮■■/  | ▮■■/  | ■  | ■| ■| ■  | ■
| ■      | ■  \ ■  /▮■■■| ■  \ ■| ■  | ■| ■  ■  | ■  ■  | ■  | ■| ■| ■  | ■
| ■    ■| ■  | ■ /■__  ■| ■  | ■| ■  | ■| ■\  ■ | ■\  ■ | ■  | ■| ■| ■  | ■
|  ■■■/| ■  | ■|  ▮■■■| ■  | ■|  ■■■/| ■ \  ■| ■ \  ■|  ■■■/| ■|  ■■■/
 \______/ |__/  |__/ \_______/|__/  |__/ \______/ |__/  \__/|__/  \__/ \______/ |__/ \______/ */
                                                                                              
/**                                                                                               
  ____        _        _____ _           __        __            _     _ 
 |  _ \ _   _| | ___  |_   _| |__   ___  \ \      / /__  _ __ __| |___| |
 | |_) | | | | |/ _ \   | | | '_ \ / _ \  \ \ /\ / / _ \| '__/ _` / __| |
 |  _ <| |_| | |  __/   | | | | | |  __/   \ V  V / (_) | | | (_| \__ \_|
 |_| \_\\__,_|_|\___|   |_| |_| |_|\___|    \_/\_/ \___/|_|  \__,_|___(_)
 
 */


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

let GUEST_PERMISSION: any;
// 구버전 Node 호환을 위해 isMaster/isWorker를 그대로 사용한다.
const Cluster = require("cluster") as typeof import("cluster") & { isMaster: boolean; isWorker: boolean };
import Const = require('../const');
import Lizard = require('../sub/lizard');
import JLog = require('../sub/jjlog');
const PENALTY: { [id: string]: any } = {};
// 게임 도중 나가기 패널티 설정 (필요하면 여기 숫자만 바꾸면 됩니다)
const PENALTY_BASE_MS = 10 * 1000;       // 1회당 늘어나는 시간 (기존: 60초)
const PENALTY_MAX_MS = 30 * 1000;        // 최대 제한 시간 (기존: 무제한 누적)
const PENALTY_RESET_MS = 10 * 60 * 1000; // 마지막 패널티 후 이 시간이 지나면 횟수 초기화
// 망할 셧다운제 var Ajae = require("../sub/ajae");
let DB: any;
let SHOP: any;
let DIC: any;
let ROOM: any;
let _rid: any;
let Rule: any;
const guestProfiles: any[] = [];
let CHAN: any;
const channel: any = process.env['CHANNEL'] || 0;

const NUM_SLAVES = 4;
const GUEST_IMAGE = "/img/kkutu/guest.png";
const MAX_OKG = 18;
const PER_OKG = 600000;

export let NIGHT = false;
export const hooks: {
	onClientMessage?: ($c: any, msg: any) => void;
	onClientClosed?: ($c: any, code: any) => void;
} = {};

export function init(_DB: any, _DIC: any, _ROOM: any, _GUEST_PERMISSION: any, _CHAN?: any) {
	var i, k;

	DB = _DB;
	DIC = _DIC;
	ROOM = _ROOM;
	GUEST_PERMISSION = _GUEST_PERMISSION;
	CHAN = _CHAN;
	_rid = 100;
	// 망할 셧다운제 if(Cluster.isMaster) setInterval(exports.processAjae, 60000);
	DB.kkutu_shop.find().on(function ($shop: any) {
		SHOP = {};

		$shop.forEach(function (item: any) {
			SHOP[item._id] = item;
		});
	});
	Rule = {};
	for (i in Const.RULE) {
		k = Const.RULE[i].rule;
		Rule[k] = require(`./games/${k.toLowerCase()}`);
		Rule[k].init(DB, DIC);
	}
}
/* 망할 셧다운제
export const processAjae = function(){
	var i;
	
	NIGHT = (new Date()).getHours() < 6;
	if(NIGHT: any){
		for(i in DIC){
			if(!DIC[i].isAjae){
				DIC[i].sendError(440);
				DIC[i].socket.close();
			}
		}
	}
};
*/
export function getUserList() {
	var i, res = {};

	for (i in DIC) {
		res[i] = DIC[i].getData();
	}

	return res;
}
export function getRoomList() {
	var i, res = {};

	for (i in ROOM) {
		res[i] = ROOM[i].getData();
	}

	return res;
}
export function narrate(list: any, type: any, data: any) {
	list.forEach(function (v: any) {
		if (DIC[v]) DIC[v].send(type, data);
	});
}
export function publish(type: any, data: any, _room?: any) {
	var i;

	if (Cluster.isMaster) {
		for (i in DIC) {
			DIC[i].send(type, data);
		}
	} else if (Cluster.isWorker) {
		if (type == "room") process.send({ type: "room-publish", data: data, password: _room });
		else for (i in DIC) {
			DIC[i].send(type, data);
		}
	}
}
export class Robot {
	[key: string]: any;
	id: string;
	robot: boolean;
	game: Record<string, any>;
	data: Record<string, any>;
	place: any;
	target: any;
	equip: Record<string, any>;
	level: any;

	constructor(target: any, place: any, level: any) {
		this.id = target + place + Math.floor(Math.random() * 1000000000);
		this.robot = true;
		this.game = {};
		this.data = {};
		this.place = place;
		this.target = target;
		this.equip = { robot: true };

		this.setLevel(level);
		this.setTeam(0);
	}

	getData() {
		return {
			id: this.id,
			robot: true,
			game: this.game,
			data: this.data,
			place: this.place,
			target: this.target,
			equip: this.equip,
			level: this.level,
			ready: true
		};
	}

	setLevel(level: any) {
		this.level = level;
		this.data.score = Math.pow(10, level + 2);
	}

	setTeam(team: any) {
		this.game.team = team;
	}

	send() { }
	obtain() { }
	invokeWordPiece(_text: any, _coef: any) { }

	publish(type: any, data: any, _noBlock?: any) {
		if (this.target == null) {
			for (const i in DIC) {
				if (DIC[i].place == this.place) DIC[i].send(type, data);
			}
		} else if (DIC[this.target]) {
			DIC[this.target].send(type, data);
		}
	}

	chat(msg: any, _code?: any) {
		this.publish('chat', { value: msg });
	}
}
export class Data {
	[key: string]: any;
	score: number;
	playTime: number;
	connectDate: number;
	record: Record<string, number[]>;

	constructor(data?: any) {
		if (!data) data = {};

		this.score = data.score || 0;
		this.playTime = data.playTime || 0;
		this.connectDate = data.connectDate || 0;
		this.record = {};
		for (const j of Const.GAME_TYPE) {
			this.record[j] = data.record ? (data.record[j] || [0, 0, 0, 0]) : [0, 0, 0, 0];
			if (!this.record[j][3]) this.record[j][3] = 0;
		}
	}
}
export class WebServer {
	[key: string]: any;
	socket: any;

	constructor(socket: any) {
		this.socket = socket;
		socket.on('message', (msg: any) => this.onWebServerMessage(typeof msg === 'string' ? msg : msg.toString()));
	}

	send(type: any, data?: any) {
		const r = data || {};
		r.type = type;
		if (this.socket.readyState == 1) this.socket.send(JSON.stringify(r));
	}

	onWebServerMessage(msg: any) {
		try { msg = JSON.parse(msg); } catch (e: any) { return; }
		if (!msg || typeof msg !== 'object') return;

		switch (msg.type) {
			case 'seek':
				this.send('seek', { value: Object.keys(DIC).length });
				break;
			case 'narrate-friend':
				if (Array.isArray(msg.list)) {
					narrate(msg.list, 'friend', { id: msg.id, s: msg.s, stat: msg.stat });
				}
				break;
			default:
		}
	}
}
export class Client {
	[key: string]: any;
	id: string;
	profile: any;
	guest: boolean;
	isAjae: boolean;
	nickname: string;
	socket: any;
	place: number;
	team: number;
	ready: boolean;
	game: Record<string, any>;
	subPlace: number;
	error: boolean;
	blocked: boolean;
	spam: number;
	_pub: Date;
	sid: any;

	constructor(socket: any, profile: any, sid: any) {
		if (typeof profile === 'string') {
			try { profile = JSON.parse(profile); } catch (_e) { profile = null; }
		}
		const isGuest = !profile || !profile.id || profile.guest === true || profile.id === sid;
		this.sid = sid;

		if (profile && profile.id && !isGuest) {
			this.id = profile.id;
			this.profile = profile;
			this.guest = false;
			this.isAjae = true;
			delete this.profile.token;
			delete this.profile.sid;
		} else {
			this.id = "guest__" + sid;
			this.guest = true;
			this.isAjae = false;
			this.profile = {
				id: "guest__" + sid,
				title: getGuestName(sid),
				image: GUEST_IMAGE
			};
		}
		this.nickname = this.profile.title || this.profile.name;
		this.socket = socket;
		this.place = 0;
		this.team = 0;
		this.ready = false;
		this.game = {};

		this.subPlace = 0;
		this.error = false;
		this.blocked = false;
		this.spam = 0;
		this._pub = new Date();

		socket.on('close', (code: any) => {
			if (ROOM[this.place]) ROOM[this.place].go(this);
			if (this.subPlace && this.pracRoom) this.pracRoom.go(this);
			if (hooks.onClientClosed) hooks.onClientClosed(this, code);
		});
		socket.on('message', (msg: any) => {
			if (!msg) return;
			const rawMsg = typeof msg === 'string' ? msg : msg.toString();
			let data: any;

			try { data = JSON.parse(rawMsg); } catch (e: any) { data = { error: 400 }; }
			if (!data || typeof data !== 'object' || Array.isArray(data)) {
				data = { error: 400 };
			}
			if (data.error) return;

			if (data.type === 'ping') {
				this.send('pong', { t: data.t });
				return;
			}

			const isPictureQuizEvent = data && data.type === 'pictureQuiz';
			if (!isPictureQuizEvent) JLog.log(`채널 @${channel} 메시지 #${this.id}: ${msg}`);
			if (Cluster.isWorker && !isPictureQuizEvent) process.send!({ type: "tail-report", id: this.id, chan: channel, place: this.place, msg: data });

			try {
				if (hooks.onClientMessage) hooks.onClientMessage(this, data);
			} catch (err: any) {
				JLog.error(`클라이언트 메시지 처리 중 오류 (#${this.id}): ${err && err.stack ? err.stack : err}`);
			}
		});
	}

	onOKG(time: any) {
		if (Cluster.isMaster) return;
		const d = (new Date()).getDate();
		let updated = false;

		if (this.guest) return;
		if (d != this.data.connectDate) {
			this.data.connectDate = d;
			this.data.playTime = 0;
			this.okgCount = 0;
		}
		this.data.playTime += time;

		while (this.data.playTime >= PER_OKG * (this.okgCount + 1)) {
			if (this.okgCount >= MAX_OKG) break;
			this.okgCount++;
			updated = true;
		}
		if (updated) {
			this.send('okg', { time: this.data.playTime, count: this.okgCount });
		}
	}

	getData(gaming?: any) {
		const o: { [key: string]: any } = {
			id: this.id,
			guest: this.guest,
			admin: this.admin,
			game: {
				ready: this.ready,
				form: this.form,
				team: this.team,
				practice: this.subPlace,
				score: this.game.score,
				item: this.game.item
			}
		};
		if (!gaming) {
			o.nickname = this.nickname;
			o.exordial = this.exordial;
			o.profile = this.profile;
			o.place = this.place;
			o.data = this.data;
			o.money = this.money;
			o.equip = this.equip;
		}
		return o;
	}

	updateProfile(data: any) {
		if (!data || typeof data !== 'object') return;
		if (typeof data.nickname === 'string' && data.nickname) {
			this.nickname = this.profile.title = this.profile.name = data.nickname;
			if (DIC[data.id]) DIC[data.id].nickname = DIC[data.id].profile.title = DIC[data.id].profile.name = data.nickname;
		}
		if (typeof data.exordial === 'string') {
			this.exordial = data.exordial;
			if (DIC[data.id]) DIC[data.id].exordial = data.exordial;
		}
	}

	send(type: any, data?: any) {
		const r = data || {};
		r.type = type;
		if (this.socket && this.socket.readyState == 1) this.socket.send(JSON.stringify(r));
	}

	sendError(code: any, msg?: any) {
		this.send('error', { code: code, message: msg });
	}

	publish(type: any, data: any, noBlock?: any, diff?: any) {
		const now = new Date();
		const st = now.getTime() - this._pub.getTime();
		if (this.admin) noBlock = true;
		if (!noBlock) {
			if (st <= Const.SPAM_ADD_DELAY) this.spam++;
			else if (st >= Const.SPAM_CLEAR_DELAY) this.spam = 0;
			if (this.spam >= Const.SPAM_LIMIT) {
				if (!this.blocked) this.numSpam = 0;
				this.blocked = true;
			}
			this._pub = now;
			if (this.blocked) {
				if (st < Const.BLOCKED_LENGTH) {
					if (++this.numSpam >= Const.KICK_BY_SPAM) {
						if (Cluster.isWorker) process.send!({ type: "kick", target: this.id });
						return this.socket.close();
					}
					return this.send('blocked');
				} else {
					this.blocked = false;
					this.spam = 0;
				}
			}
		}
		data.profile = this.profile;
		if (this.subPlace && type != 'chat') this.send(type, data);
		else for (const i in DIC) {
			if (DIC[i].place == this.place) {
				if (diff && data && data.ID !== undefined) {
					if (i == data.ID) {
						DIC[i].send(type, Object.assign({ profile: this.profile, ID: data.ID, ME: data.ME }, data.ME || {}));
					} else {
						DIC[i].send(type, Object.assign({ profile: this.profile, ID: data.ID, OTHER: data.OTHER }, data.OTHER || {}));
					}
				} else {
					DIC[i].send(type, data);
				}
			}
		}
		if (Cluster.isWorker && type == 'user') process.send!({ type: "user-publish", data: data });
	}

	chat(msg: any, code?: any) {
		if (this.noChat) return this.send('chat', { notice: true, code: 443 });
		if (!code && !this.admin) {
			const now = Date.now();
			if (this.lastMsg === msg && (now - (this.lastMsgTime || 0)) < 5000) {
				return this.send('chat', { notice: true, code: 461 });
			}
			this.lastMsg = msg;
			this.lastMsgTime = now;
		}
		this.publish('chat', { value: msg, notice: code ? true : false, code: code });
	}

	checkExpire() {
		const nowDate = new Date();
		const d = nowDate.getDate();
		const expired: string[] = [];
		const now = nowDate.getTime() * 0.001;

		if (d != this.data.connectDate) {
			this.data.connectDate = d;
			this.data.playTime = 0;
		}
		for (const i in this.box) {
			if (!this.box[i]) {
				delete this.box[i];
				continue;
			}
			if (!this.box[i].expire) continue;
			if (this.box[i].expire < now) {
				let gr = (SHOP && SHOP[i]) ? SHOP[i].group : null;
				if (gr) {
					if (gr.substr(0, 3) == "BDG") gr = "BDG";
					if (this.equip[gr] == i) delete this.equip[gr];
					if (gr == "Mhand") {
						if (this.equip["Mlhand"] == i) delete this.equip["Mlhand"];
						if (this.equip["Mrhand"] == i) delete this.equip["Mrhand"];
					}
				}
				delete this.box[i];
				expired.push(i);
			}
		}
		if (expired.length) {
			this.send('expired', { list: expired });
			this.flush(this.box, this.equip);
		}
	}

	refresh() {
		const my = this;
		const R = new Lizard.Tail();

		if (my.guest) {
			my.equip = {};
			my.box = {};
			my.data = new Data();
			my.money = 0;
			my.friends = {};

			R.go({ result: 200 });
		} else DB.users.findOne(['_id', my.id]).on(function ($user: any) {
			const first = !$user;
			let black = first ? "" : $user.black;
			const blockedUntil = (first || !$user.blockedUntil) ? null : $user.blockedUntil;

			if (first) $user = { nickname: my.nickname, money: 0 };
			if (black == "null") black = false;
			if (black == "chat") {
				black = false;
				my.noChat = true;
			}
			my.nickname = $user.nickname;
			my.exordial = $user.exordial || "";
			my.equip = $user.equip || {};
			my.box = $user.box || {};
			my.data = new Data($user.kkutu);
			my.money = Number($user.money);
			my.friends = $user.friends || {};
			if (first) {
				my.flush();
				DB.users.update(['_id', my.id]).set(['nickname', my.nickname || "별명 미지정"]).on(function () {
					if (!my.nickname) JLog.warn(`OAuth로부터 별명을 받아오지 못한 유저가 있습니다. #${my.id}`);
				});
			} else {
				my.checkExpire();
				my.okgCount = Math.floor((my.data.playTime || 0) / PER_OKG);
			}
			if (black) {
				if (blockedUntil) R.go({ result: 444, black: black, blockedUntil: blockedUntil });
				else R.go({ result: 444, black: black });
			}
			else if (Cluster.isMaster && $user.server && !my.admin) R.go({ result: 409, black: $user.server });
			else if (NIGHT && my.isAjae === false) R.go({ result: 440 });
			else R.go({ result: 200 });
		});
		return R;
	}

	flush(box?: any, equip?: any, friends?: any) {
		const my = this;
		const R = new Lizard.Tail();

		if (my.guest) {
			R.go({ id: my.id, prev: 0 });
			return R;
		}
		DB.users.upsert(['_id', my.id]).set(
			!isNaN(my.money) ? ['money', my.money] : undefined,
			(my.data && !isNaN(my.data.score)) ? ['kkutu', my.data] : undefined,
			box ? ['box', my.box] : undefined,
			equip ? ['equip', my.equip] : undefined,
			friends ? ['friends', my.friends] : undefined
		).on(function () {
			DB.redis.getGlobal(my.id).then(function (_res: any) {
				DB.redis.putGlobal(my.id, my.data.score).then(function () {
					JLog.log(`정보 업데이트됨 [${my.id}] 점수=${my.data.score} 핑=${my.money}`);
					R.go({ id: my.id, prev: _res });
				});
			});
		});
		return R;
	}

	invokeWordPiece(text: any, coef: any) {
		if (!this.game.wpc) return;
		if (Math.random() <= 0.04 * coef) {
			const v = text.charAt(Math.floor(Math.random() * text.length));
			if (!v.match(/[a-z가-힣]/)) return;
			this.game.wpc.push(v);
		}
	}

	enter(room: any, spec?: any, pass?: any) {
		const my = this;
		const sid = this.sid;
		if (PENALTY[my.id]) {
			const now = Date.now();
			if (PENALTY[my.id].until > now) {
				const remain = Math.ceil((PENALTY[my.id].until - now) / 1000);
				return my.send('error', { code: 459, time: remain });
			} else {
				delete PENALTY[my.id];
			}
		}
		let $room: any;

		if (my.place) {
			my.send('roomStuck');
			JLog.warn(`방 ${room.id}에 이미 있는 장소 ${my.place}에서 ${my.id}가 들어가려고 함!`);
			return;
		} else if (room.id) {
			$room = ROOM[room.id];

			if (!$room) {
				if (Cluster.isMaster) {
					for (const i in CHAN) CHAN[i].send({ type: "room-invalid", room: room });
				} else {
					process.send!({ type: "room-invalid", room: room });
				}
				return my.sendError(430, room.id);
			}
			if (!spec) {
				if ($room.opts.spectator && !my.admin) {
					return my.send('error', { code: 465 });
				} else if ($room.gaming) {
					return my.send('error', { code: 416, target: $room.id });
				} else if (my.guest && !GUEST_PERMISSION.enter) {
					return my.sendError(401);
				}
			}
			if ($room.players.length >= $room.limit + (spec ? Const.MAX_OBSERVER : 0)) {
				return my.sendError(429);
			}
			if ($room.players.indexOf(my.id) != -1) {
				return my.sendError(409);
			}
			if (Cluster.isMaster) {
				my.send('preRoom', { id: $room.id, pw: room.password, channel: $room.channel });
				CHAN[$room.channel].send({ type: "room-reserve", session: sid, room: room, spec: spec, pass: pass });
				$room = undefined;
			} else {
				if (!pass && $room) {
					if ($room.kicked.indexOf(my.id) != -1) {
						return my.sendError(406);
					}
					if ($room.password != room.password && $room.password) {
						$room = undefined;
						return my.sendError(403);
					}
				}
			}
		} else if (my.guest && !GUEST_PERMISSION.enter) {
			my.sendError(401);
		} else {
			if (Cluster.isMaster) {
				const av = getFreeChannel();

				room.id = _rid;
				room._create = true;
				my.send('preRoom', { id: _rid, channel: av });
				CHAN[av].send({ type: "room-reserve", create: true, session: sid, room: room });

				do {
					if (++_rid > 999) _rid = 100;
				} while (ROOM[_rid]);
			} else {
				if (room._id) {
					room.id = room._id;
					delete room._id;
				}
				if (my.place != 0) {
					my.sendError(409);
				}
				$room = new Room(room, getFreeChannel());

				process.send!({ type: "room-new", target: my.id, room: $room.getData() });
				ROOM[$room.id] = $room;
				spec = false;
			}
		}
		if ($room) {
			if (spec) $room.spectate(my, room.password);
			else $room.come(my, room.password, pass);
		}
	}

	leave(kickVote?: any) {
		const $room = ROOM[this.place];

		if (this.kickTimer) {
			clearTimeout(this.kickTimer);
			this.kickTimer = null;
		}
		if (this.subPlace) {
			if (this.pracRoom) {
				this.pracRoom.interrupt();
				this.pracRoom.go(this);
				delete this.pracRoom;
			}
			this.subPlace = 0;
			if ($room) this.send('room', { target: this.id, room: $room.getData() });
			this.publish('user', this.getData());
			if (!kickVote) return;
		}
		if ($room) $room.go(this, kickVote);
	}

	setForm(mode: any) {
		const $room = ROOM[this.place];
		if (!$room) return;

		this.form = mode;
		this.ready = false;
		this.publish('user', this.getData());
	}

	setTeam(team: any) {
		this.team = team;
		this.publish('user', this.getData(), true);
	}

	kick(target: any, kickVote?: any) {
		const $room = ROOM[this.place];
		if (!$room) return;
		let len = $room.players.length;

		if (target == null) {
			$room.removeAI(kickVote);
			return;
		}
		for (const p of $room.players) {
			if (p && p.robot) len--;
		}
		if (len < 4) kickVote = { target: target, Y: 1, N: 0 };
		if (kickVote) {
			$room.kicked.push(target);
			$room.kickVote = null;
			for (const p of $room.players) {
				const $c = DIC[p];
				if ($c && $c.kickTimer) {
					clearTimeout($c.kickTimer);
					$c.kickTimer = null;
				}
			}
			if (DIC[target]) DIC[target].leave(kickVote);
		} else {
			$room.kickVote = { target: target, Y: 1, N: 0, list: [] };
			for (const p of $room.players) {
				const $c = DIC[p];
				if (!$c) continue;
				if ($c.id == $room.master) continue;
				if ($c.id == target) continue;

				$c.kickTimer = setTimeout(() => $c.kickVote($c, true), 10000);
			}
			this.publish('kickVote', $room.kickVote, true);
		}
	}

	kickVote(client: any, agree: any) {
		const $room = ROOM[client.place];
		if (!$room) return;

		const $m = DIC[$room.master];
		if ($room.kickVote) {
			if ($room.kickVote.list.indexOf(client.id) != -1) {
				clearTimeout(client.kickTimer);
				return;
			}
			let humLen = 0;
			for (const p of $room.players) {
				if (p && !p.robot) humLen++;
			}
			$room.kickVote[agree ? 'Y' : 'N']++;
			if ($room.kickVote.list.push(client.id) >= humLen - 2) {
				const kv = $room.kickVote;
				$room.kickVote = null;
				for (const p of $room.players) {
					const $c = DIC[p];
					if ($c && $c.kickTimer) {
						clearTimeout($c.kickTimer);
						$c.kickTimer = null;
					}
				}
				if ($room.gaming) return;

				if ($m) {
					if (kv.Y >= kv.N) $m.kick(kv.target, kv);
					else $m.publish('kickDeny', { target: kv.target, Y: kv.Y, N: kv.N }, true);
				}
			}
		}
		clearTimeout(client.kickTimer);
	}

	toggle() {
		const $room = ROOM[this.place];
		if (!$room) return;
		if ($room.master == this.id) return;
		if (this.form != "J") return;

		this.ready = !this.ready;
		this.publish('user', this.getData());
	}

	start() {
		const $room = ROOM[this.place];
		if (!$room) return;
		if ($room.master != this.id) return;
		if ($room.players.length < (this.admin ? 1 : 2)) return this.sendError(411);

		$room.ready();
	}

	practice(level: any) {
		const $room = ROOM[this.place];
		if (!$room) return;
		if ($room.gaming) return;
		if (this.subPlace) return;
		if (this.form != "J") return;
		if (Const.GAME_TYPE[$room.mode] === "KPQ") return this.sendError(439);
		const pr = $room.preReady();
		if (pr) return this.sendError(pr);

		this.team = 0;
		this.ready = false;
		const ud = this.getData();
		this.pracRoom = new Room($room.getData());
		this.pracRoom.id = $room.id + 1000;
		ud.game.practice = this.pracRoom.id;
		this.publish('user', ud, true);
		this.pracRoom.time = $room.time;
		this.pracRoom.limit = 1;
		this.pracRoom.password = "";
		this.pracRoom.practice = true;
		this.pracRoom.isPractice = true;
		this.subPlace = this.pracRoom.id;
		this.pracRoom.come(this);
		this.pracRoom.start(level);
		this.pracRoom.game.hum = 1;
	}

	setRoom(room: any) {
		const $room = ROOM[this.place];
		if ($room) {
			if (!$room.gaming) {
				if ($room.master == this.id) {
					$room.set(room);
					publish('room', { target: this.id, room: $room.getData(), modify: true }, room.password);
				} else {
					this.sendError(400);
				}
			}
		} else {
			this.sendError(400);
		}
	}

	applyEquipOptions(rw: any) {
		const pm = rw.playTime / 60000;
		rw._score = Math.round(rw.score);
		rw._money = Math.round(rw.money);
		rw._blog = [];
		this.checkExpire();
		for (const i in this.equip) {
			const $obj = SHOP[this.equip[i]];
			if (!$obj || !$obj.options) continue;
			for (const j in $obj.options) {
				if (j == "gEXP") rw.score += rw._score * $obj.options[j];
				else if (j == "hEXP") rw.score += $obj.options[j] * pm;
				else if (j == "gMNY") rw.money += rw._money * $obj.options[j];
				else if (j == "hMNY") rw.money += $obj.options[j] * pm;
				else continue;
				rw._blog.push("q" + j + $obj.options[j]);
			}
		}
		if (rw.together && this.okgCount > 0) {
			const bonus = 0.05 * this.okgCount;
			rw.score += rw._score * bonus;
			rw.money += rw._money * bonus;
			rw._blog.push("kgEXP" + bonus);
			rw._blog.push("kgMNY" + bonus);
		}
		rw.score = Math.round(rw.score);
		rw.money = Math.round(rw.money);
	}

	obtain(k: any, q: any, flush?: any) {
		if (this.guest) return;
		Const.obtainBoxItem(this, k, q);

		this.send('obtain', { key: k, q: q });
		if (flush) this.flush(true);
	}

	addFriend(id: any) {
		const fd = DIC[id];
		if (!fd) return;
		this.friends[id] = fd.profile.title || fd.profile.name;
		this.flush(false, false, true);
		this.send('friendEdit', { friends: this.friends });
	}

	removeFriend(id: any) {
		const myId = this.id;
		DB.users.findOne(['_id', id]).limit(['friends', true]).on(function ($doc: any) {
			if (!$doc || !$doc.friends) return;
			const f = $doc.friends;
			delete f[myId];
			DB.users.update(['_id', id]).set(['friends', f]).on();
		});
		delete this.friends[id];
		this.flush(false, false, true);
		this.send('friendEdit', { friends: this.friends });
	}
}
const GAME_TIMER_KEYS = [
	'_rrt', '_pqTimer', 'turnTimer', 'robotTimer',
	'hintTimer', 'hintTimer2', 'qTimer', 'loadingTimer',
	'_loadingT', '_readyT', '_turnT'
];

export class Room {
	[key: string]: any;
	id: any;
	channel: any;
	opts: Record<string, any>;
	pq: Record<string, any>;
	title: any;
	password: any;
	limit: number;
	mode: any;
	rule: any;
	connRule?: string;
	round: number;
	time: number;
	db: string;
	master: any;
	tail: any[];
	players: any[];
	kicked: any[];
	kickVote: any;
	gaming: boolean;
	game: Record<string, any>;
	isPractice: boolean;

	constructor(room: any, channel?: any) {
		this.id = room.id || _rid;
		this.channel = channel;
		this.opts = {};
		this.pq = {};
		this.master = null;
		this.tail = [];
		this.players = [];
		this.kicked = [];
		this.kickVote = null;

		this.gaming = false;
		this.game = {};
		this.isPractice = false;

		this.roundReady = this.roundReady.bind(this);
		this.turnStart = this.turnStart.bind(this);
		this.turnNext = this.turnNext.bind(this);
		this.turnEnd = this.turnEnd.bind(this);
		this.roundEnd = this.roundEnd.bind(this);
		this.readyRobot = this.readyRobot.bind(this);
		this.turnRobot = this.turnRobot.bind(this);
		this.submit = this.submit.bind(this);

		this.set(room);
	}

	getWordTable(lang?: any) {
		lang = lang || this.rule.lang;
		const db = this.rule.rule === "Classic" ? this.db : "w";

		if (lang !== "ko" || db === "w") return DB.kkutu[lang];
		return DB.kkutu[lang + "_" + db];
	}

	getData() {
		const readies: Record<string, any> = {};
		const pls: any[] = [];
		const seq = this.game.seq ? this.game.seq.map(filterRobot) : [];
		let o: any;

		for (const p of this.players) {
			if ((o = DIC[p])) {
				readies[p] = {
					r: o.ready || o.game.ready,
					f: o.form || o.game.form,
					t: o.team || o.game.team,
					p: o.subPlace
				};
			}
			pls.push(filterRobot(p));
		}
		return {
			id: this.id,
			channel: this.channel,
			title: this.title,
			password: this.password ? true : false,
			limit: this.limit,
			mode: this.mode,
			db: this.db,
			rule: this.connRule,
			round: this.round,
			time: this.time,
			master: this.master,
			players: pls,
			readies: readies,
			gaming: this.gaming,
			game: {
				round: this.game.round,
				turn: this.game.turn,
				seq: seq,
				title: this.game.title,
				mission: this.game.mission
			},
			practice: this.practice ? true : false,
			opts: this.opts,
			pq: this.pq
		};
	}

	addAI(caller: any) {
		if (this.players.length >= this.limit) {
			return caller.sendError(429);
		}
		if (this.gaming) {
			return caller.send('error', { code: 416, target: this.id });
		}
		if (!this.rule.ai) {
			return caller.sendError(415);
		}
		const level = caller.admin ? 5 : 2;

		this.players.push(new Robot(null, this.id, level));
		this.export();
	}

	setAI(target: any, level: any, team: any) {
		for (const p of this.players) {
			if (!p || !p.robot) continue;
			if (p.id == target) {
				p.setLevel(level);
				p.setTeam(team);
				this.export();
				return true;
			}
		}
		return false;
	}

	removeAI(target?: any, noEx?: any) {
		for (let i = 0; i < this.players.length; i++) {
			const p = this.players[i];
			if (!p || !p.robot) continue;
			if (!target || p.id == target) {
				if (p._timer) clearTimeout(p._timer);
				if (this.gaming && this.game && this.game.seq) {
					const j = this.game.seq.indexOf(p);
					if (j != -1) {
						this.game.seq.splice(j, 1);
						if (this.game.turn > j) {
							this.game.turn--;
							if (this.game.turn < 0) this.game.turn = Math.max(0, this.game.seq.length - 1);
						}
						if (this.game.turn >= this.game.seq.length) this.game.turn = 0;
					}
				}
				this.players.splice(i, 1);
				if (!noEx) this.export();
				return true;
			}
		}
		return false;
	}

	come(client: any, _password?: any, _pass?: any) {
		if (!this.practice) client.place = this.id;

		if (this.players.push(client.id) == 1) {
			this.master = client.id;
		}
		if (Cluster.isWorker) {
			client.ready = false;
			client.team = 0;
			client.cameWhenGaming = false;
			client.form = "J";

			if (!this.practice) process.send!({ type: "room-come", target: client.id, id: this.id });
			this.export(client.id);
		}
	}

	spectate(client: any, password?: any) {
		if (!this.practice) client.place = this.id;
		const len = this.players.push(client.id);

		if (Cluster.isWorker) {
			client.ready = false;
			client.team = 0;
			client.cameWhenGaming = true;
			client.form = (len > this.limit) ? "O" : "S";

			process.send!({ type: "room-spectate", target: client.id, id: this.id, pw: password });
			this.export(client.id, false, true);
		}
	}

	go(client: any, kickVote?: any) {
		const my = this;
		let x = my.players.indexOf(client.id);
		let me: boolean;

		if (client.kickTimer) {
			clearTimeout(client.kickTimer);
			client.kickTimer = null;
		}

		if (x == -1) {
			client.place = 0;
			if (my.players.length < 1) {
				my.interrupt();
				delete ROOM[my.id];
			}
			return client.sendError ? client.sendError(409) : null;
		}

		if (my.gaming && !client.admin && !my.practice && !my.isPractice) {
			let hasRobots = false;
			let hasHuman = false;
			for (const p of my.players) {
				if (p && p.robot) hasRobots = true;
				if (p && !p.robot) hasHuman = true;
			}
			if (hasHuman && !hasRobots) {
				if (!PENALTY[client.id]) {
					PENALTY[client.id] = { count: 0, until: 0 };
				}
				if (PENALTY[client.id].until && Date.now() - PENALTY[client.id].until > PENALTY_RESET_MS) {
					PENALTY[client.id].count = 0;
				}
				PENALTY[client.id].count++;
				const banTime = Math.min(PENALTY[client.id].count * PENALTY_BASE_MS, PENALTY_MAX_MS);
				PENALTY[client.id].until = Date.now() + banTime;
			}
		}

		my.players.splice(x, 1);
		client.game = {};
		if (client.id == my.master || !DIC[my.master]) {
			let nextMaster: any = null;
			for (const p of my.players) {
				if (p && !p.robot && DIC[p]) {
					nextMaster = p;
					break;
				}
			}
			if (nextMaster) {
				my.master = nextMaster;
			} else {
				while (my.removeAI(false, true));
				my.master = my.players[0];
			}
		}
		if (DIC[my.master]) {
			DIC[my.master].ready = false;
			if (my.gaming) {
				x = my.game.seq ? my.game.seq.indexOf(client.id) : -1;
				if (x != -1) {
					me = my.game.turn == x;
					const wasActiveTurn = me && !my.game.late;
					if (my.game.seq.length <= 2) {
						my.game.seq.splice(x, 1);
						my.roundEnd();
					} else {
						if (wasActiveTurn) {
							clearTimeout(my.game._rrt);
							clearTimeout(my.game.turnTimer);
							clearTimeout(my.game.robotTimer);
							clearTimeout(my.game.qTimer);
							my.game.loading = false;
							if (my.rule && my.rule.ewq) {
								if (Cluster.isWorker) my.turnEnd();
							}
						}
						my.game.seq.splice(x, 1);
						if (my.game.turn > x) {
							my.game.turn--;
							if (my.game.turn < 0) my.game.turn = my.game.seq.length - 1;
						}
						if (my.game.turn >= my.game.seq.length) my.game.turn = 0;
						if (my.game.opponent && my.game.seq.length > 0) {
							my.game.opponent = {};
							for (let oi = 0; oi < my.game.seq.length; oi++) {
								const curP = my.game.seq[oi];
								const nxtP = my.game.seq[(oi + 1) % my.game.seq.length];
								const curId = (typeof curP === 'object') ? curP.id : curP;
								const nxtId = (typeof nxtP === 'object') ? nxtP.id : nxtP;
								my.game.opponent[curId] = nxtId;
							}
						}
						if (wasActiveTurn && (!my.rule || !my.rule.ewq) && Cluster.isWorker && my.gaming) {
							my.turnStart(true);
						}
					}
				}
			}
		} else {
			while (my.removeAI(false, true));
			my.players = [];
			if (my.gaming) {
				my.interrupt();
				my.game.late = true;
				my.gaming = false;
				my.game = {};
			}
			delete ROOM[my.id];
			if (Cluster.isMaster && !my.practice) {
				publish('room', { room: { id: my.id, players: [] } });
			}
		}
		if (my.practice) {
			my.interrupt();
			client.subPlace = 0;
		} else client.place = 0;

		if (Cluster.isWorker) {
			if (!my.practice) {
				if (client.socket && client.socket.readyState === 1) {
					client.socket.close();
				}
				process.send!({ type: "room-go", target: client.id, id: my.id, removed: !ROOM.hasOwnProperty(my.id) });
			}
			my.export(client.id, kickVote);
		}
	}

	set(room: any) {
		const my = this;
		let ijc: any, ij: any;

		my.title = room.title;
		my.password = room.password;
		my.limit = Math.max(Math.min(8, my.players.length), Math.round(room.limit));
		my.mode = room.mode;
		my.rule = Const.getRule(room.mode);
		if (room.mode === 0 || room.mode === 15) {
			my.connRule = room.rule || "samsam";
		}
		my.round = Math.round(room.round);
		my.time = room.time * my.rule.time;
		my.db = my.rule.lang === "ko" && ["g", "p", "u"].indexOf(room.db) !== -1 ? room.db : "w";
		my.pq = room.pq;
		if (room.opts && my.opts) {
			for (const i in Const.OPTIONS) {
				const k = Const.OPTIONS[i].name.toLowerCase();
				my.opts[k] = room.opts[k] && my.rule.opts.includes(i);
			}
			if (my.opts.unknownword || my.opts.symbol) {
				my.opts.manner = false;
				my.opts.gentle = false;
				my.opts.injeong = false;
				my.opts.loanword = false;
				my.opts.strict = false;
			} else {
				if (my.opts.manner) {
					my.opts.gentle = false;
				} else if (my.opts.gentle) {
					my.opts.manner = false;
				}
			}
			if (my.opts.randomturn) {
				my.opts.reverse = false;
			} else if (my.opts.reverse) {
				my.opts.randomturn = false;
			}
			if (!my.opts.mission) {
				my.opts.randommission = false;
			}
			if (!my.opts.free && !my.opts.unknownword) {
				my.opts.boom = false;
			}
			if ((ijc = my.rule.opts.includes("ijp"))) {
				ij = (Const as any)[`${my.rule.lang.toUpperCase()}_IJP`];
				my.opts.injpick = (room.opts.injpick || []).filter(function (item: any) { return ij.includes(item); });
				if (!my.opts.injeong && my.rule.lang === "ko") {
					my.opts.injpick = my.opts.injpick.filter(function (item: any) { return Const.KO_THEME.includes(item); });
				}
			} else my.opts.injpick = [];
			if (my.rule.opts.includes("sqj")) {
				my.opts.speedquizpick = room.opts.speedquizpick || [];
			} else my.opts.speedquizpick = [];
		}
		if (!my.rule.ai) {
			while (my.removeAI(false, true));
		}
		for (const p of my.players) {
			if (DIC[p]) DIC[p].ready = false;
		}
	}

	preReady(teams?: any) {
		const my = this;
		let t = 0, l = 0;
		const avTeam: number[] = [];

		if (teams) {
			if (teams[0].length) {
				if (teams[1].length > 1 || teams[2].length > 1 || teams[3].length > 1 || teams[4].length > 1) return 418;
			} else {
				for (let i = 1; i < 5; i++) {
					const j = teams[i].length;
					if (j) {
						if (t) {
							if (t != j) return 418;
						} else t = j;
						l++;
						avTeam.push(i);
					}
				}
				if (l < 2) return 418;
				my._avTeam = shuffle(avTeam);
			}
		}
		if (!my.rule) return 400;
		if (my.rule.opts.includes("ijp")) {
			if (!my.opts.injpick) return 400;
			if (!my.opts.injpick.length) return 413;
			if (!my.opts.injpick.every(function (item: any) {
				return !Const.IJP_EXCEPT.includes(item);
			})) return 414;
		}
		if (my.rule.opts.includes("sqj")) {
			if (!my.opts.speedquizpick) return 400;
			if (!my.opts.speedquizpick.length) return 413;
		}
		return false;
	}

	ready() {
		const my = this;
		let all = true;
		let len = 0;
		let hum = 0;
		const teams: any[][] = [[], [], [], [], []];

		for (const p of my.players) {
			if (p.robot) {
				len++;
				teams[p.game.team].push(p);
				continue;
			}
			if (!DIC[p]) continue;
			if (DIC[p].form == "S") continue;

			len++;
			hum++;
			teams[DIC[p].team].push(p);

			if (p == my.master) continue;
			if (!DIC[p].ready) {
				all = false;
				break;
			}
		}
		if (!DIC[my.master]) return;
		if (hum < 1 && !DIC[my.master].admin) return DIC[my.master].sendError(460);
		if (len < (DIC[my.master].admin ? 1 : 2)) return DIC[my.master].sendError(411);
		const prErr = my.preReady(teams);
		if (prErr) return DIC[my.master].sendError(prErr);
		if (all) {
			for (const p of my.players) {
				const $client = DIC[p];
				if ($client && $client.subPlace && $client.pracRoom) {
					$client.pracRoom.go($client);
					$client.subPlace = 0;
				}
			}
			my._teams = teams;
			my.start();
		} else DIC[my.master].sendError(412);
	}

	start(pracLevel?: any) {
		const my = this;
		let o: any, hum = 0;
		const now = (new Date()).getTime();

		my.gaming = true;
		my.game.late = true;
		my.game.round = 0;
		my.game.turn = 0;
		my.game.seq = [];
		my.game.robots = [];
		if (my.practice) {
			my.game.robots.push(o = new Robot(my.master, my.id, pracLevel));
			my.game.seq.push(o, my.master);
		} else {
			for (const p of my.players) {
				if (p.robot) {
					my.game.robots.push(p);
				} else {
					if (!(o = DIC[p])) continue;
					if (o.form != "J") continue;
					hum++;
				}
				if (p) my.game.seq.push(p);
			}
			if (my._avTeam) {
				const totalPlayers = my.game.seq.length;
				const teamCount = my._avTeam.length;
				my.game.seq = [];
				for (let i = 0; i < totalPlayers; i++) {
					const v = my._teams[my._avTeam[i % teamCount]].shift();
					if (!v) continue;
					my.game.seq[i] = v;
				}
			} else {
				my.game.seq = shuffle(my.game.seq);
			}
		}
		my.game.mission = null;
		for (const s of my.game.seq) {
			o = DIC[s] || s;
			if (!o || !o.game) continue;

			o.playAt = now;
			o.ready = false;
			o.game.score = 0;
			o.game.bonus = 0;
			o.game.item = [];
			o.game.wpc = [];
		}
		my.game.hum = hum;
		if (my.opts.reverse && my.game.seq.length > 0) {
			my.game.turn = my.game.seq.length - 1;
		}
		my.getTitle().then(function (title: any) {
			if (!my.gaming) return;
			my.game.title = title;
			my.export();
			my.game._rrt = setTimeout(my.roundReady, 2000);
		});
		my.byMaster('starting', { target: my.id }, true);
		delete my._avTeam;
		delete my._teams;
	}

	roundReady() {
		if (!this.gaming) return;
		return this.route("roundReady");
	}

	interrupt() {
		if (this.game) {
			for (const key of GAME_TIMER_KEYS) {
				if (this.game[key]) clearTimeout(this.game[key]);
			}
			if (this.game.robots) {
				for (const r of this.game.robots) {
					if (r) {
						clearTimeout(r._timer);
						clearTimeout(r._timerCatch);
						clearTimeout(r._timerSeek);
					}
				}
			}
		}
	}

	roundEnd(data?: any) {
		const my = this;
		let o: any, rw: any;
		const res: any[] = [];
		const users: Record<string, any> = {};
		let pv = -1;
		let suv: any[] = [];
		const teams: any[] = [null, [], [], [], []];
		let sumScore = 0;
		const now = (new Date()).getTime();

		my.interrupt();
		for (const p of my.players) {
			o = DIC[p];
			if (!o) continue;
			if (o.cameWhenGaming) {
				o.cameWhenGaming = false;
				if (o.form == "O") {
					o.sendError(428);
					o.leave();
					continue;
				}
				o.setForm("J");
			}
		}
		if (my.game.seq) {
			for (const s of my.game.seq) {
				o = DIC[s] || s;
				if (!o) continue;
				if (o.robot) {
					if (o.game.team) teams[o.game.team].push(o.game.score);
				} else if (o.team) teams[o.team].push(o.game.score);
			}
		}
		for (let i = 1; i < 5; i++) {
			if ((o = teams[i].length)) {
				teams[i] = [o, teams[i].reduce(function (p: any, item: any) { return p + item; }, 0)];
			}
		}
		if (my.game.seq) {
			for (const s of my.game.seq) {
				o = DIC[s];
				if (!o) continue;
				sumScore += o.game.score;
				res.push({ id: o.id, score: o.team ? teams[o.team][1] : o.game.score, dim: o.team ? teams[o.team][0] : 1 });
			}
		}
		res.sort(function (a: any, b: any) { return b.score - a.score; });
		const rl = res.length;

		for (let i = 0; i < res.length; i++) {
			o = DIC[res[i].id];
			if (pv == res[i].score) {
				res[i].rank = res[i - 1].rank;
			} else {
				res[i].rank = i;
			}
			pv = res[i].score;
			rw = getRewards(my.mode, o.game.score / res[i].dim, o.game.bonus, res[i].rank, rl, sumScore);
			rw.playTime = now - o.playAt;
			o.applyEquipOptions(rw);
			if (Const.GAME_TYPE[my.mode] === "ALL" || my.opts.unknownword || my.opts.free || my.opts.symbol) {
				rw.score = 0;
				rw.money = 0;
			}
			if (rw.together) {
				if (o.game.wpc) o.game.wpc.forEach(function (item: any) { o.obtain("$WPC" + item, 1); });
				o.onOKG(rw.playTime);
			}
			res[i].reward = rw;
			o.data.score += rw.score || 0;
			o.money += rw.money || 0;
			if (!o.data.record[Const.GAME_TYPE[my.mode]]) {
				o.data.record[Const.GAME_TYPE[my.mode]] = [0, 0, 0, 0];
			}
			o.data.record[Const.GAME_TYPE[my.mode]][3] += rw.playTime;
			if (Const.GAME_TYPE[my.mode] !== "ALL" && !my.opts.unknownword && !my.opts.symbol) {
				o.data.record[Const.GAME_TYPE[my.mode]][2] += rw.score || 0;
				if (!my.practice && rw.together) {
					o.data.record[Const.GAME_TYPE[my.mode]][0]++;
					if (res[i].rank == 0) o.data.record[Const.GAME_TYPE[my.mode]][1]++;
				}
			}
			users[o.id] = o.getData();

			suv.push(o.flush(true));
		}
		Lizard.all(suv).then(function (uds: any) {
			const rankObj: Record<string, any> = {};

			suv = [];
			for (const u of uds) {
				rankObj[u.id] = { prev: u.prev };
				suv.push(DB.redis.getSurround(u.id));
			}
			Lizard.all(suv).then(function (ranks: any) {
				for (const r of ranks) {
					if (!rankObj[r.target]) continue;
					rankObj[r.target].list = r.data;
				}
				my.byMaster('roundEnd', { result: res, users: users, ranks: rankObj, data: data }, true);
			});
		});
		my.gaming = false;
		my.export();
		delete my.game.seq;
		delete my.game.wordLength;
		delete my.game.dic;
		delete my.game._autoCache;
		delete my.game._wishCache;
		delete my.game._wsCache;
	}

	byMaster(type: any, data: any, nob?: any, diff?: any) {
		if (DIC[this.master]) DIC[this.master].publish(type, data, nob, diff);
	}

	export(target?: any, kickVote?: any, spec?: any) {
		const obj: { [key: string]: any } = { room: this.getData() };
		let o: any;

		if (!this.rule) return;
		if (target) obj.target = target;
		if (kickVote) obj.kickVote = kickVote;
		if (spec && this.gaming) {
			if (this.rule.rule == "Classic") {
				if (this.game.chain) obj.chain = this.game.chain.length;
			} else if (this.rule.rule == "Jaqwi") {
				obj.theme = this.game.theme;
				obj.conso = this.game.conso;
			} else if (this.rule.rule == "Crossword") {
				obj.prisoners = this.game.prisoners;
				obj.boards = this.game.boards;
				obj.means = this.game.means;
			}
			obj.spec = {};
			if (this.game.seq) {
				for (const s of this.game.seq) {
					if ((o = DIC[s] || s)) obj.spec[o.id] = o.game ? o.game.score : 0;
				}
			}
		}
		if (this.practice) {
			if (DIC[this.master || target]) DIC[this.master || target].send('room', obj);
		} else {
			publish('room', obj, this.password);
		}
	}

	turnStart(force?: any) {
		if (!this.gaming) return;
		return this.route("turnStart", force);
	}

	readyRobot(robot: any) {
		if (!this.gaming) return;
		return this.route("readyRobot", robot);
	}

	turnRobot(robot: any, text: any, data?: any) {
		if (!this.gaming) return false;
		return this.submit(robot, text, data);
	}

	turnNext(force?: any) {
		if (!this.gaming) return;
		if (!this.game.seq) return;

		if (this.opts.randomturn) {
			this.game.turn = (this.game.turn + Math.floor(Math.random() * (this.game.seq.length - 2 + 1)) + 1) % this.game.seq.length;
		} else if (this.opts.reverse) {
			this.game.turn = (this.game.turn - 1 + this.game.seq.length) % this.game.seq.length;
		} else {
			this.game.turn = (this.game.turn + 1) % this.game.seq.length;
		}
		this.turnStart(force);
	}

	turnEnd() {
		return this.route("turnEnd");
	}

	submit(client: any, text: any, data?: any) {
		return this.route("submit", client, text, data);
	}

	getScore(text: any, delay?: any, ignoreMission?: any) {
		return this.routeSync("getScore", text, delay, ignoreMission);
	}

	getTurnSpeed(rt: any) {
		if (rt < 5000) return 10;
		else if (rt < 11000) return 9;
		else if (rt < 18000) return 8;
		else if (rt < 26000) return 7;
		else if (rt < 35000) return 6;
		else if (rt < 45000) return 5;
		else if (rt < 56000) return 4;
		else if (rt < 68000) return 3;
		else if (rt < 81000) return 2;
		else if (rt < 95000) return 1;
		else return 0;
	}

	getTitle() {
		return this.route("getTitle");
	}

	route(func: any, ...args: any[]) {
		const cf = this.checkRoute(func);
		if (!cf) return;
		return cf.apply(this, args);
	}

	routeSync(func: any, ...args: any[]) {
		return this.route(func, ...args);
	}

	checkRoute(func: any) {
		let c: any;
		if (!this.rule) return JLog.warn("알 수 없는 모드: " + this.mode), false;
		if (!(c = Rule[this.rule.rule])) return JLog.warn("알 수 없는 규칙: " + this.rule.rule), false;
		if (!c[func]) return JLog.warn("알 수 없는 함수: " + func), false;
		return c[func];
	}
}
function getFreeChannel() {
	var i, list = {};

	if (Cluster.isMaster) {
		var mk = 1;

		for (i in CHAN) {
			// if(CHAN[i].isDead()) continue;
			list[i] = 0;
		}
		for (i in ROOM) {
			// if(!list.hasOwnProperty(i)) continue;
			mk = ROOM[i].channel;
			list[mk]++;
		}
		for (i in list) {
			if (list[i] < list[mk]) mk = i;
		}
		return Number(mk);
	} else {
		return channel || 0;
	}
}
function getGuestName(sid: any) {
	var i, len = sid.length, res = 0;

	for (i = 0; i < len; i++) {
		res += sid.charCodeAt(i) * (i + 1);
	}
	return "GUEST" + (1000 + (res % 9000));
}
export const ENABLE_ROUND_TIME = [5, 10, 30, 60, 90, 120, 150];
export const ENABLE_FORM = ["S", "J"];
export const MODE_LENGTH = Const.GAME_TYPE.length;

export function validateRoomSpec($c: any, msg: any): boolean {
	let stable = true;
	if (!msg.title) stable = false;
	if (!msg.limit) stable = false;
	if (!msg.round) stable = false;
	if (!msg.time) stable = false;
	if (!msg.opts) stable = false;
	if (!msg.rule) {
		msg.rule = "samsam";
	}

	msg.code = false;
	msg.limit = Number(msg.limit);
	msg.mode = Number(msg.mode);
	msg.round = Number(msg.round);
	msg.time = Number(msg.time);
	msg.rule = String(msg.rule);

	if (isNaN(msg.limit)) stable = false;
	if (isNaN(msg.mode)) stable = false;
	if (isNaN(msg.round)) stable = false;
	if (isNaN(msg.time)) stable = false;
	if (!['sasa', 'samsam', 'sami', 'ii'].includes(msg.rule)) stable = false;

	if (stable) {
		if (msg.title.length > 20) stable = false;
		if (msg.password && msg.password.length > 20) stable = false;
		if (msg.limit < ($c.admin ? 1 : 2) || msg.limit > 8) {
			msg.code = 432;
			stable = false;
		}
		if (msg.mode < 0 || msg.mode >= MODE_LENGTH) stable = false;
		const maxRound = $c.admin ? 20 : 10;
		if (msg.round < 1 || msg.round > maxRound) {
			msg.code = 433;
			stable = false;
		}
		if (ENABLE_ROUND_TIME.indexOf(msg.time) == -1) stable = false;
	}
	return stable;
}

const shuffle = Const.shuffle;

const REWARD_MODE_MULTIPLIER: Record<string, number> = {
	KKT: 1.65, KSH: 0.75, CSQ: 0.8, KCW: 1.2, KTY: 0.65,
	KAP: 1, HUN: 0.73, KDA: 0.65, KSS: 0.8, KMH: 0.85,
	KKK: 2, MOQ: 0.85, ALL: 0.4, KTT: 0.65, KRH: 0.77,
	KAT: 1.8, KSQ: 1, KPQ: 0.88, SCR: 0.95, KSW: 0.6
};

function getRewards(mode: any, score: any, bonus: any, rank: any, all: any, ss: any) {
	const rw: { score: number; money: number; together?: boolean } = { score: 0, money: 0 };
	score = Math.max(0, Number(score) || 0);
	const sr = ss > 0 ? score / ss : 0;

	const mult = REWARD_MODE_MULTIPLIER[Const.GAME_TYPE[mode]] || 0;
	rw.score += score * mult;

	rw.score = rw.score
		* (0.77 + 0.05 * (all - rank) * (all - rank))
		* 1.25 / (1 + 1.25 * sr * sr)
		;
	rw.money = 3 + rw.score * 0.03;
	if (all < 2) {
		rw.score = rw.score * 0.05;
		rw.money = rw.money * 0.05;
	} else {
		rw.together = true;
	}
	rw.score += bonus;
	rw.score = rw.score * 3 || 0;
	rw.money = rw.money * 5 || 0;

	return rw;
}
function filterRobot(item: any) {
	if (!item) return {};
	return (item.robot && item.getData) ? item.getData() : item;
}
