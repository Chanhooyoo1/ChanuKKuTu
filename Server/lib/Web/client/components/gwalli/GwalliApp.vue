<template>
	<div id="vue-gwalli-app">
		<fieldset>
			<legend>자격</legend>
			<input id="db-password" v-model="password" type="password" placeholder="암호" />
			<input id="db-lang" v-model="lang" placeholder="테이블" />
		</fieldset>

		<!-- 상점 DB 다루기 -->
		<fieldset>
			<legend>상점 DB 다루기</legend>
			<div>
				<input id="shop-word" v-model="shopQuery" placeholder="품목 (~ALL)" />
				<button id="shop-go" @click="loadShop">조회</button>
				<button id="shop-hide" @click="hideExistingShop = !hideExistingShop">숨기기</button>
				<div>
					<table>
						<thead>
							<tr>
								<td>#</td>
								<td title="cost">가격</td>
								<td title="hit">사용 횟수</td>
								<td title="term">유효기간</td>
								<td title="group">분류</td>
								<td title="updatedAt">수정일</td>
								<td title="options">옵션</td>
								<td title="name_ko_KR">이름(한국어)</td>
								<td title="desc_ko_KR">설명(한국어)</td>
								<td title="name_en_US">이름(영어)</td>
								<td title="desc_en_US">설명(영어)</td>
							</tr>
						</thead>
						<tbody id="shop-data">
							<tr
								v-for="(item, idx) in shopRows"
								v-show="!hideExistingShop || item.isNew"
								:key="idx"
								:id="'gu-' + item._id"
								:class="{ 'gu-new': item.isNew }"
							>
								<td><input v-model="item._id" style="width: 100px;" /></td>
								<td><input v-model="item.cost" style="width: 50px;" /></td>
								<td><input v-model="item.hit" style="width: 50px;" /></td>
								<td><input v-model="item.term" style="width: 50px;" /></td>
								<td><input v-model="item.group" style="width: 50px;" /></td>
								<td><input v-model="item.updatedAt" style="width: 50px;" /></td>
								<td><input v-model="item.options" style="width: 200px;" /></td>
								<td><input v-model="item.name_ko_KR" style="width: 200px;" /></td>
								<td><input v-model="item.desc_ko_KR" style="width: 200px;" /></td>
								<td><input v-model="item.name_en_US" style="width: 200px;" /></td>
								<td><input v-model="item.desc_en_US" style="width: 200px;" /></td>
							</tr>
						</tbody>
					</table>
				</div>
				<button id="shop-add" @click="addShopRow">추가</button>
				<button id="shop-apply" @click="applyShop">적용</button>
			</div>
		</fieldset>

		<!-- 유저 DB 다루기 -->
		<fieldset>
			<legend>유저 DB 다루기</legend>
			<div>
				<input id="user-id" v-model="userIdQuery" placeholder="ID" />
				<input id="user-nick" v-model="userNickQuery" placeholder="닉네임" />
				<button id="user-go" @click="loadUsers">조회</button>
				<div>
					<table>
						<thead>
							<tr>
								<td>#</td>
								<td title="money">재화</td>
								<td title="kkutu">끄투 정보</td>
								<td title="box">보관함</td>
								<td title="equip">장착된 아이템 정보</td>
								<td title="nickname">닉네임</td>
								<td title="nickChanged">닉네임 변경일</td>
								<td title="exordial">소개말</td>
								<td title="server">서버</td>
								<td title="lastLogin">마지막 접속</td>
								<td title="black">차단 여부</td>
								<td title="blockedUntil">차단 만료일</td>
								<td title="friends">친구 목록</td>
							</tr>
						</thead>
						<tbody id="user-data">
							<tr v-for="(u, idx) in userRows" :key="idx" :id="'ur-' + u._id">
								<td><input v-model="u._id" style="width: 100px;" /></td>
								<td><input v-model="u.money" style="width: 100px;" /></td>
								<td><input v-model="u.kkutu" style="width: 200px;" /></td>
								<td><input v-model="u.box" style="width: 200px;" /></td>
								<td><input v-model="u.equip" style="width: 200px;" /></td>
								<td><input v-model="u.nickname" style="width: 100px;" /></td>
								<td><input v-model="u.nickChanged" style="width: 100px;" /></td>
								<td><input v-model="u.exordial" style="width: 100px;" /></td>
								<td><input v-model="u.server" style="width: 50px;" /></td>
								<td><input v-model="u.lastLogin" style="width: 50px;" /></td>
								<td><input v-model="u.black" style="width: 100px;" /></td>
								<td><input v-model="u.blockedUntil" style="width: 100px;" /></td>
								<td><input v-model="u.friends" style="width: 100px;" /></td>
							</tr>
						</tbody>
					</table>
				</div>
				<button id="user-apply" @click="applyUsers">적용</button>
			</div>
		</fieldset>

		<!-- IP 차단 관리 -->
		<fieldset>
			<legend>IP 차단 관리</legend>
			<div>
				<input id="ipblock-ip" v-model="ipAddress" placeholder="IP 주소" />
				<input id="ipblock-reason" v-model="ipReason" placeholder="차단 사유" />
				<input id="ipblock-days" v-model="ipDays" placeholder="기간(일, 비우면 영구)" />
				<button id="ipblock-ban" @click="submitIpAction('ban')">차단</button>
				<button id="ipblock-unban" @click="submitIpAction('unban')">해제</button>
				<button id="ipblock-go" @click="loadIpBlockList">목록 조회</button>
				<div>
					<table>
						<thead>
							<tr>
								<td>IP</td>
								<td>사유</td>
								<td>만료일</td>
							</tr>
						</thead>
						<tbody id="ipblock-data">
							<tr v-for="row in ipBlockRows" :key="row._id">
								<td>{{ row._id }}</td>
								<td>{{ row.reasonBlocked || '' }}</td>
								<td>{{ formatUntil(row.ipBlockedUntil) }}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>
		</fieldset>

		<!-- 유저 감시하기 -->
		<fieldset>
			<legend>유저 감시하기</legend>
			<div>
				<input id="gamsi-id" v-model="gamsiInput" placeholder="ID (,로 구분)" />
				<button id="gamsi-go" @click="startGamsi">감시</button>
				<div>
					<table>
						<thead>
							<tr>
								<td>#</td>
								<td>닉네임</td>
								<td>서버 (소속)</td>
							</tr>
						</thead>
						<tbody id="gamsi-data">
							<tr v-for="g in gamsiRows" :key="g.id" :id="'gamsi-' + g.id">
								<td>{{ g.id }}</td>
								<td>{{ g.title }}</td>
								<td>
									<a
										v-if="g.server !== null && g.server !== undefined && g.server !== '-'"
										target="_blank"
										:href="'/?server=' + g.server"
									>
										{{ g.server }}
									</a>
									<span v-else>{{ g.server }}</span>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>
		</fieldset>

		<!-- 끄투 DB 다루기 -->
		<fieldset>
			<legend>끄투 DB 다루기</legend>
			<div>
				<input id="db-word" v-model="dbWord" placeholder="단어" />
				<button id="db-go" @click="loadWord">조회</button>
				<div id="word-data">
					<div id="wd-id"></div>
					<input id="wd-flag" v-model="wordFlag" />
					<table>
						<thead>
							<tr>
								<td>#</td>
								<td title="type">유형</td>
								<td title="theme">주제</td>
								<td title="mean">뜻</td>
								<td>행동</td>
							</tr>
						</thead>
						<tbody id="wd-data">
							<tr v-for="(w, idx) in wordRows" :key="idx" :id="'wr-' + w.key">
								<td>{{ w.key }}</td>
								<td><input v-model="w.type" style="width: 50px;" /></td>
								<td><input v-model="w.theme" style="width: 50px;" /></td>
								<td><input v-model="w.mean" style="width: 600px;" /></td>
								<td>
									<button style="float: left;" @click="moveWordRow(idx, -1, $event)">▲</button>
									<button style="float: left;" @click="removeWordRow(idx)">X</button>
									<button style="float: left;" @click="editWordRowKey(idx)">?</button>
									<button style="float: left;" @click="moveWordRow(idx, 1, $event)">▼</button>
								</td>
							</tr>
						</tbody>
					</table>
				</div>
				<div id="word-flag"></div>
				<div id="word-hit"></div>
				<button id="word-add" @click="addWordRow">추가</button>
				<button id="db-apply" @click="applyWord">적용</button>
			</div>
		</fieldset>

		<!-- 끄투 DB에 단어 추가하기 -->
		<fieldset>
			<legend>끄투 DB에 단어 추가하기</legend>
			<div>
				<input id="db-theme" v-model="bulkTheme" placeholder="주제 (~부터 적으면 검색)" />
				<textarea id="db-list" v-model="bulkList" rows="20" cols="100"></textarea>
				<button id="db-ok" @click="submitBulkWords">확인</button>
			</div>
		</fieldset>
	</div>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue';

const password = ref<string>('');
const lang = ref<string>('ko');

// Shop state
const shopQuery = ref<string>('');
const hideExistingShop = ref<boolean>(false);
const shopRows = ref<any[]>([]);

// User state
const userIdQuery = ref<string>('');
const userNickQuery = ref<string>('');
const userRows = ref<any[]>([]);

// IP Block state
const ipAddress = ref<string>('');
const ipReason = ref<string>('');
const ipDays = ref<string>('');
const ipBlockRows = ref<any[]>([]);

// Gamsi state
const gamsiInput = ref<string>('');
const gamsiRows = ref<Array<{ id: string; title: string; server: any }>>([]);
let gamsiTimer: number | null = null;
let gamsiIndex = 0;

// Word DB state
const dbWord = ref<string>('');
const wordFlag = ref<string>('');
const wordRows = ref<Array<{ key: string; type: string; theme: string; mean: string }>>([]);

// Bulk word state
const bulkTheme = ref<string>('');
const bulkList = ref<string>('');

async function postForm(url: string, data: Record<string, string>) {
	const body = new URLSearchParams(data);
	const res = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
		body: body.toString(),
	});
	return res.text();
}

async function loadShop() {
	const res = await fetch(`/gwalli/shop/${encodeURIComponent(shopQuery.value)}`);
	const data = await res.json();
	const descMap: Record<string, any> = {};
	for (const d of data.desc || []) {
		descMap[d._id] = d;
	}
	shopRows.value = (data.goods || []).map((item: any) => {
		const desc = descMap[item._id] || {};
		return {
			_id: item._id,
			cost: item.cost ?? '',
			hit: item.hit ?? '',
			term: item.term ?? '',
			group: item.group ?? '',
			updatedAt: item.updatedAt ?? '',
			options: JSON.stringify(item.options || {}),
			name_ko_KR: desc.name_ko_KR || '',
			desc_ko_KR: desc.desc_ko_KR || '',
			name_en_US: desc.name_en_US || '',
			desc_en_US: desc.desc_en_US || '',
			isNew: false,
		};
	});
}

function addShopRow() {
	const nid = prompt('식별자');
	if (!nid) return;
	shopRows.value.push({
		_id: nid,
		cost: '',
		hit: '',
		term: '',
		group: '',
		updatedAt: '',
		options: '{}',
		name_ko_KR: '',
		desc_ko_KR: '',
		name_en_US: '',
		desc_en_US: '',
		isNew: true,
	});
}

async function applyShop() {
	const visibleRows = shopRows.value.filter((r) => !hideExistingShop.value || r.isNew);
	const list = visibleRows.map((r) => ({
		_id: r._id,
		core: {
			cost: r.cost,
			hit: r.hit || 0,
			term: r.term || 0,
			group: r.group,
			updatedAt: r.updatedAt || Date.now(),
			options: r.options,
		},
		text: {
			name_ko_KR: r.name_ko_KR,
			desc_ko_KR: r.desc_ko_KR,
			name_en_US: r.name_en_US,
			desc_en_US: r.desc_en_US,
		},
	}));
	const msg = await postForm('/gwalli/shop', {
		list: JSON.stringify({ list }),
		pw: password.value,
	});
	alert(msg);
}

async function loadUsers() {
	const res = await fetch(
		`/gwalli/users?id=${encodeURIComponent(userIdQuery.value)}&name=${encodeURIComponent(userNickQuery.value)}`
	);
	const data = await res.json();
	userRows.value = (data.list || []).map((item: any) => ({
		_id: item._id,
		money: item.money ?? '',
		kkutu: JSON.stringify(item.kkutu || {}),
		box: JSON.stringify(item.box || {}),
		equip: JSON.stringify(item.equip || {}),
		nickname: item.nickname ?? '',
		nickChanged: item.nickChanged ?? '',
		exordial: item.exordial ?? '',
		server: item.server ?? '',
		lastLogin: item.lastLogin ?? '',
		black: item.black ?? '',
		blockedUntil: item.blockedUntil ?? '',
		friends: JSON.stringify(item.friends || {}),
	}));
}

async function applyUsers() {
	const msg = await postForm('/gwalli/users', {
		list: JSON.stringify({ list: userRows.value }),
		pw: password.value,
	});
	alert(msg);
}

function formatUntil(val: any) {
	if (val && Number(val) > 0) {
		return new Date(Number(val)).toLocaleString();
	}
	return '영구';
}

async function loadIpBlockList() {
	const res = await fetch('/gwalli/ipblock');
	const data = await res.json();
	ipBlockRows.value = data.list || [];
}

async function submitIpAction(action: 'ban' | 'unban') {
	const payload: Record<string, string> = {
		pw: password.value,
		action,
		ip: ipAddress.value,
	};
	if (action === 'ban') {
		payload.reason = ipReason.value;
		payload.days = ipDays.value;
	}
	const msg = await postForm('/gwalli/ipblock', payload);
	alert(msg);
	loadIpBlockList();
}

function startGamsi() {
	if (gamsiTimer) {
		window.clearInterval(gamsiTimer);
		gamsiTimer = null;
	}
	const ids = gamsiInput.value
		.split(/,\s*/)
		.map((s) => s.trim())
		.filter(Boolean);
	if (!ids.length) return;

	gamsiRows.value = ids.map((id) => ({ id, title: '감시 시작', server: '-' }));
	gamsiIndex = 0;

	async function pollNext() {
		const row = gamsiRows.value[gamsiIndex];
		if (!row) return;
		gamsiIndex = (gamsiIndex + 1) % gamsiRows.value.length;
		try {
			const res = await fetch(`/gwalli/gamsi?id=${encodeURIComponent(row.id)}`);
			const data = await res.json();
			if (!data) {
				row.title = '(없는 사용자)';
				row.server = '-';
			} else {
				row.title = data.title || '-';
				row.server = data.server;
			}
		} catch (_e) {}
	}

	for (let k = 0; k < ids.length; k++) pollNext();
	gamsiTimer = window.setInterval(pollNext, 10000);
}

async function loadWord() {
	const res = await fetch(
		`/gwalli/kkutudb/${encodeURIComponent(dbWord.value)}?lang=${encodeURIComponent(lang.value)}`
	);
	const data = await res.json();
	const types: string[] = data.type ? String(data.type).split(',') : [];
	const themes: string[] = data.theme ? String(data.theme).split(',') : [];
	const means = data.mean
		? String(data.mean)
				.split(/＂[0-9]+＂/)
				.slice(1)
				.map((m1) =>
					m1.indexOf('［') === -1
						? [[m1]]
						: m1
								.split(/［[0-9]+］/)
								.slice(1)
								.map((m2) => m2.split(/（[0-9]+）/).slice(1))
				)
		: [[[]]];

	wordFlag.value = data.flag ?? '';
	const list: Array<{ key: string; type: string; theme: string; mean: string }> = [];
	means.forEach((m1, x1) => {
		m1.forEach((m2, x2) => {
			const tVal = types.shift() || '';
			m2.forEach((m3, x3) => {
				const thVal = themes.shift() || '';
				list.push({
					key: `${x1}-${x2}-${x3}`,
					type: tVal,
					theme: thVal,
					mean: m3 || '',
				});
			});
		});
	});
	wordRows.value = list;
}

function addWordRow() {
	const key = prompt('key (-로 구분)');
	if (!key) return;
	wordRows.value.push({ key, type: '', theme: '', mean: '' });
}

function removeWordRow(idx: number) {
	wordRows.value.splice(idx, 1);
}

function editWordRowKey(idx: number) {
	const nextKey = prompt('새 key', wordRows.value[idx].key);
	if (nextKey) {
		wordRows.value[idx].key = nextKey;
	}
}

function moveWordRow(idx: number, dir: -1 | 1, e: MouseEvent) {
	const targetIdx = idx + dir;
	if (targetIdx < 0 || targetIdx >= wordRows.value.length) return;
	if (e.shiftKey) {
		const tmpKey = wordRows.value[idx].key;
		wordRows.value[idx].key = wordRows.value[targetIdx].key;
		wordRows.value[targetIdx].key = tmpKey;
	}
	const [item] = wordRows.value.splice(idx, 1);
	wordRows.value.splice(targetIdx, 0, item);
}

async function applyWord() {
	const obj: any = {
		_id: dbWord.value,
		flag: wordFlag.value,
		type: [],
		theme: [],
		mean: [],
	};
	let pvt: any = false;

	for (const row of wordRows.value) {
		const key = row.key.split('-').map((x) => Number(x));
		const tk = `${key[0]}-${key[1]}`;
		if (pvt !== tk) {
			obj.type.push(row.type);
			pvt = tk;
		}
		obj.theme.push(row.theme);
		if (!obj.mean[key[0]]) obj.mean[key[0]] = [];
		if (!obj.mean[key[0]][key[1]]) obj.mean[key[0]][key[1]] = [];
		obj.mean[key[0]][key[1]][key[2]] = row.mean;
	}

	obj.type = obj.type.join(',');
	obj.theme = obj.theme.join(',');
	obj.mean = obj.mean
		.map((m1: any, x1: number) => {
			if (lang.value === 'ko') {
				return (
					`＂${x1 + 1}＂` +
					m1
						.map(
							(m2: any, x2: number) =>
								`［${x2 + 1}］` +
								m2.map((m3: any, x3: number) => `（${x3 + 1}）${m3}`).join('')
						)
						.join('')
				);
			}
			return `＂${x1 + 1}＂${m1}`;
		})
		.join('');

	const msg = await postForm(`/gwalli/kkutudb/${encodeURIComponent(dbWord.value)}`, {
		pw: password.value,
		lang: lang.value,
		data: JSON.stringify(obj),
	});
	alert(msg);
}

async function submitBulkWords() {
	if (bulkTheme.value.charAt(0) === '~') {
		bulkList.value = '';
		const res = await fetch(
			`/gwalli/kkututheme?theme=${encodeURIComponent(bulkTheme.value.slice(1))}&lang=${encodeURIComponent(lang.value)}`
		);
		const data = await res.json();
		bulkList.value = (data.list || []).join('\n');
	} else {
		const msg = await postForm('/gwalli/kkutudb', {
			pw: password.value,
			lang: lang.value,
			theme: bulkTheme.value,
			list: bulkList.value,
		});
		alert(msg);
	}
}

onUnmounted(() => {
	if (gamsiTimer) window.clearInterval(gamsiTimer);
});
</script>
