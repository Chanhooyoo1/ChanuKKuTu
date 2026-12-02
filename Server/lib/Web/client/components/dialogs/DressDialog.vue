<template>
	<BaseDialog id="DressDiag" :width="600" :height="310" :title="t('dress')" @open="onOpen">
		<div class="dialog-bar">
			<h4 style="width: 150px;">{{ t('myNickname') }}</h4>
			<input
				id="dress-nickname"
				v-model="nickname"
				type="textfield"
				:placeholder="t('myNicknameX')"
				style="width: 435px;"
				maxlength="16"
			/>
		</div>
		<div class="dialog-bar">
			<h4 style="width: 150px;">{{ t('myExordial') }}</h4>
			<input
				id="dress-exordial"
				v-model="exordial"
				type="textfield"
				:placeholder="t('myExordialX')"
				style="width: 435px;"
				maxlength="100"
			/>
		</div>
		<div class="dialog-bar" style="width: 150px;">
			<MoremiAvatar
				id="dress-view"
				:equip="myEquip"
				customStyle="float: left; width: 150px; height: 150px;"
			/>
			<h4 style="width: 100%; font-weight: bold;">{{ t('myMoremi') }}</h4>
		</div>
		<div class="dialog-bar" style="padding: 5px; width: 440px;">
			<div style="border-bottom: 1px solid #CCCCCC; height: 20px;">
				<div
					v-for="cat in categories"
					:key="cat.name"
					:id="'dress-type-' + cat.name"
					class="category-filter dress-type"
					:class="{ selected: selectedCat === cat.name }"
					:value="cat.groups"
					@click="selectCategory(cat.name, cat.groups)"
				>
					{{ t('category_' + cat.name) }}
				</div>
			</div>
			<div id="dress-goods" class="goods-box">
				<div
					v-for="item in filteredGoods"
					:key="item.key"
					:id="'dress-' + item.key"
					class="dress-item"
					:class="{ 'dress-equipped': item.equipped }"
					@click="onItemClick(item, $event)"
				>
					<div
						class="jt-image dress-item-image"
						:style="{ backgroundImage: `url('${item.obj.image}')` }"
					>
						x{{ item.qty }}
					</div>
					<div class="expl dress-expl" v-html="item.explHtml"></div>
				</div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="dress-ok" :disabled="savingProfile" @click="saveProfile">{{ t('OK') }}</button>
			<button id="dress-cf" @click="openCharFactory">{{ t('charFactory') }}</button>
			<button id="dress-wardrobe" @click="openWardrobe">{{ t('wardrobe') }}</button>
			<button id="dress-enhance">{{ t('Enhance') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import MoremiAvatar from '../common/MoremiAvatar.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';
import { getInitMeta } from '../../composables/useInitMeta';
import { apiGet, apiPost } from '../../composables/useApi';

const store = useDialogStore();
const { t } = useI18n();

const nickname = ref<string>('');
const exordial = ref<string>('');
const selectedCat = ref<string>('all');
const selectedGroups = ref<string>('');
const savingProfile = ref<boolean>(false);

const categories = computed(() => {
	const meta = getInitMeta();
	const cats = meta.CATEGORIES || [];
	const groups = meta.GROUPS || {};
	return cats.map((c) => ({
		name: c,
		groups: (groups[c] || []).join(','),
	}));
});

const myEquip = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const my = $data.users && $data.users[$data.id];
	return (my && my.equip) || {};
});

function buildExplHtml(obj: any, equipped: boolean, expire?: number) {
	let html = `<div class="dress-item-title">${obj.name}${equipped ? t('equipped') : ''}</div>`;
	html += `<div class="dress-item-group">${t('GROUP_' + obj.group)}</div>`;
	html += `<div class="dress-item-expl">${obj.desc}</div>`;
	if (obj.term) {
		html += `<div class="dress-item-term">${Math.floor(obj.term / 86400)}${t('DATE')} ${t('ITEM_TERM')}</div>`;
	}
	if (expire) {
		html += `<div class="dress-item-term">${new Date(expire * 1000).toLocaleString()}${t('ITEM_TERMED')}</div>`;
	}
	const optLines: string[] = [];
	for (const k of Object.keys(obj.options || {})) {
		if (k === 'gif') continue;
		const prefix = k.charAt(0);
		let val = obj.options[k];
		if (prefix === 'g') val = `+${(val * 100).toFixed(1)}%p`;
		else if (prefix === 'h') val = `+${val}`;
		optLines.push(
			`<label class="item-opts-head">${t('OPTS_' + k)}</label><label class="item-opts-body">${val}</label><br>`
		);
	}
	if (optLines.length) {
		html += `<div class="dress-item-opts">${optLines.join('')}</div>`;
	}
	return html;
}

const filteredGoods = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const box = $data.box || {};
	const equip = myEquip.value;
	const iGoods = leg.iGoods;
	if (!iGoods) return [];

	for (const part of Object.keys(equip)) {
		const eqId = equip[part];
		if (eqId && !box.hasOwnProperty(eqId)) {
			box[eqId] = { value: 0 };
		}
	}

	const isAll = selectedCat.value === 'all' || !selectedGroups.value;
	const filterArr = isAll ? [] : selectedGroups.value.split(',');
	if (!isAll) {
		if (filterArr.includes('Mback') && !filterArr.includes('Mfront')) filterArr.push('Mfront');
		if (filterArr.includes('Mfront') && !filterArr.includes('Mback')) filterArr.push('Mback');
	}

	const list: any[] = [];
	for (const k of Object.keys(box)) {
		const obj = iGoods(k);
		if (!obj) continue;
		let q = box[k];
		if (typeof q === 'number') q = { value: q };
		let g = obj.group || '';
		if (g.substr(0, 3) === 'BDG') g = 'BDG';
		const equipped =
			g === 'Mhand' ? equip['Mlhand'] === k || equip['Mrhand'] === k : equip[g] === k;
		if (!q.hasOwnProperty('value') && !equipped) continue;
		if (!isAll && !filterArr.includes(obj.group)) continue;

		list.push({
			key: k,
			obj,
			qty: q.value || 0,
			expire: q.expire,
			equipped,
			explHtml: buildExplHtml(obj, equipped, q.expire),
		});
	}

	list.sort((a, b) => (a.obj.name < b.obj.name ? -1 : 1));
	return list;
});

function selectCategory(catName: string, groups: string) {
	selectedCat.value = catName;
	selectedGroups.value = groups;
	nextTick(() => {
		if (typeof (globalThis as any).expl === 'function') {
			(globalThis as any).expl();
		}
	});
}

async function onOpen() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const my = $data.users && $data.users[$data.id];
	if (my) {
		nickname.value = my.nickname || '';
		exordial.value = my.exordial || '';
	}
	selectedCat.value = 'all';
	selectedGroups.value = '';

	try {
		const data = await apiGet('/box');
		if (data.error) {
			if (leg.fail) leg.fail(data.error);
			return;
		}
		$data.box = data;
		store.notifyDataChanged();
		nextTick(() => {
			if (typeof (globalThis as any).expl === 'function') {
				(globalThis as any).expl();
			}
		});
	} catch (_e) {}
}

function onItemClick(item: any, e: MouseEvent) {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const AVAIL_EQUIP: string[] = leg.AVAIL_EQUIP || [];
	const commify = leg.commify || ((v: any) => String(v));
	const id = item.key;

	if (e.ctrlKey) {
		if (item.equipped) {
			if (leg.fail) leg.fail(426);
			return;
		}
		const paybackAmount = commify(Math.round((item.obj.cost || 0) * 0.2));
		store.showConfirm(`${t('surePayback')}${paybackAmount}${t('ping')}`, async () => {
			try {
				const data = await apiPost(`/payback/${encodeURIComponent(id)}`);
				if (data.error) {
					if (leg.fail) leg.fail(data.error);
					return;
				}
				store.showAlert(t('painback'));
				$data.box = data.box;
				if ($data.users && $data.users[$data.id]) {
					$data.users[$data.id].money = data.money;
				}
				if (leg.send) leg.send('refresh');
				if (leg.updateUI) leg.updateUI(false);
				store.notifyDataChanged();
			} catch (_e) {}
		});
	} else if (AVAIL_EQUIP.includes(item.obj.group)) {
		if (item.obj.group === 'Mhand') {
			store.showConfirm(
				t('dressWhichHand'),
				() => requestEquip(id, true),
				() => requestEquip(id, false)
			);
		} else {
			requestEquip(id, undefined);
		}
	} else if (item.obj.group === 'CNS') {
		store.showConfirm(t('sureConsume'), async () => {
			try {
				const data = await apiPost(`/consume/${encodeURIComponent(id)}`);
				if (data.error) {
					if (leg.fail) leg.fail(data.error);
					return;
				}
				if (data.exp && leg.notice) leg.notice(`${t('obtainExp')}: ${commify(data.exp)}`);
				if (data.money && leg.notice) leg.notice(`${t('obtainMoney')}: ${commify(data.money)}`);
				if (Array.isArray(data.gain)) {
					for (const g of data.gain) store.queueObtain(g);
				}
				$data.box = data.box;
				if ($data.users && $data.users[$data.id]) {
					$data.users[$data.id].data = data.data;
				}
				if (leg.send) leg.send('refresh');
				if (leg.updateMe) leg.updateMe();
				store.notifyDataChanged();
			} catch (_e) {}
		});
	}
}

function requestEquip(id: string, isLeft?: boolean) {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const L = (globalThis as any).L || {};
	const my = $data.users && $data.users[$data.id];
	if (!my) return;

	let part = ($data.shop && $data.shop[id] && $data.shop[id].group) || '';
	if (part === 'Mhand') part = isLeft ? 'Mlhand' : 'Mrhand';
	if (part.substr(0, 3) === 'BDG') part = 'BDG';
	const already = my.equip && my.equip[part] === id;
	const itemName = L[id] ? L[id][0] : id;

	store.showConfirm(`${t(already ? 'sureUnequip' : 'sureEquip')}: ${itemName}`, async () => {
		try {
			const data = await apiPost(
				`/equip/${encodeURIComponent(id)}`,
				isLeft !== undefined ? { isLeft } : undefined
			);
			if (data.error) {
				if (leg.fail) leg.fail(data.error);
				return;
			}
			$data.box = data.box;
			my.equip = data.equip;
			if (leg.send) leg.send('refresh');
			if (leg.updateUI) leg.updateUI(false);
			store.notifyDataChanged();
		} catch (_e) {}
	});
}

function saveProfile() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const L = (globalThis as any).L || {};
	const payload: Record<string, any> = {};

	if (nickname.value && nickname.value !== $data.nickname) {
		payload.nickname = nickname.value;
	}
	if (exordial.value !== undefined && exordial.value !== $data.exordial) {
		payload.exordial = exordial.value;
	}

	if (
		payload.nickname &&
		$data.NICKNAME_LIMIT &&
		$data.NICKNAME_LIMIT.REGEX &&
		$data.NICKNAME_LIMIT.REGEX.test(payload.nickname)
	) {
		store.showConfirm(
			L.confirmNickPolicy,
			() => {
				payload.nickname = payload.nickname.replace($data.NICKNAME_LIMIT.REGEX, '');
				processProfileChange(payload);
			},
			() => {
				delete payload.nickname;
				processProfileChange(payload);
			}
		);
	} else {
		processProfileChange(payload);
	}
}

function processProfileChange(payload: Record<string, any>) {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const L = (globalThis as any).L || {};

	if (!payload.nickname && payload.exordial === undefined) {
		store.hideDialog('DressDiag');
		return;
	}

	const confirmMsg =
		$data.NICKNAME_LIMIT && $data.NICKNAME_LIMIT.TERM > 0
			? String(L.confirmNickChangeLimit || '').replace('{V1}', $data.NICKNAME_LIMIT.TERM)
			: L.confirmNickChange;

	savingProfile.value = true;
	store.showConfirm(
		confirmMsg,
		async () => {
			try {
				const data = await apiPost('/profile', payload);
				if (data.error) {
					if (leg.fail) leg.fail(data.error);
					return;
				}
				const message: string[] = [];
				const my = $data.users && $data.users[$data.id];
				if (payload.nickname) {
					if (my) {
						my.nickname = payload.nickname;
						if (my.profile) {
							my.profile.title = payload.nickname;
							my.profile.name = payload.nickname;
						}
					}
					$data.nickname = payload.nickname;
					const accEl = document.getElementById('account-info');
					if (accEl) accEl.textContent = payload.nickname;
					message.push(String(L.nickChanged || '').replace('{V1}', payload.nickname));
				}
				if (payload.exordial !== undefined) {
					if (my) my.exordial = payload.exordial;
					$data.exordial = payload.exordial;
					message.push(String(L.exorChanged || '').replace('{V1}', payload.exordial));
				}
				if (leg.send) leg.send('updateProfile', payload, true);
				store.notifyDataChanged();
				store.showAlert(message.join('\n'));
			} finally {
				savingProfile.value = false;
				store.hideDialog('DressDiag');
			}
		},
		() => {
			savingProfile.value = false;
			store.hideDialog('DressDiag');
		}
	);
}

function openCharFactory() {
	const leg = store.getLegacy();
	if (leg.$data?._gaming) {
		if (leg.fail) leg.fail(438);
		return;
	}
	store.showDialog('CharFactoryDiag');
}

function openWardrobe() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data.guest) {
		if (leg.fail) leg.fail(421);
		return;
	}
	if ($data._gaming) {
		if (leg.fail) leg.fail(438);
		return;
	}
	store.showDialog('WardrobeDiag');
}
</script>
