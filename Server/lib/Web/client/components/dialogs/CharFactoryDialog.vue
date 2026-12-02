<template>
	<BaseDialog id="CharFactoryDiag" :width="500" :height="410" :title="t('charFactory')" @open="onOpen">
		<div class="dialog-bar" style="width: 300px;">
			<div id="cf-tray">
				<template v-if="tray.length">
					<div
						v-for="(item, idx) in trayItems"
						:key="idx"
						:id="'cf-tray-' + item.key"
						class="jt-image"
						:style="{ backgroundImage: `url(${item.image})` }"
						@click="removeFromTray(idx)"
					></div>
				</template>
				<h4 v-else style="padding-top: 8px; width: 100%;" v-html="t('cfTray')"></h4>
			</div>
			<div id="cf-dict" v-html="dictOutput"></div>
		</div>
		<div class="dialog-bar" style="width: 200px;">
			<h4 style="border-bottom: 1px solid #CCCCCC; width: 100%; height: 24px;">
				{{ t('cfReward') }}
			</h4>
			<div id="cf-reward">
				<div v-for="rew in rewards" :key="rew.key" class="cf-rew-item">
					<div
						class="jt-image cf-rew-image"
						:style="{ backgroundImage: `url(${rew.image})` }"
					></div>
					<div style="width: 100px;">
						<div style="width: 100px;" v-html="rew.name"></div>
						<div class="cf-rew-value">x{{ rew.value }}</div>
					</div>
					<div class="cf-rew-rate">{{ rew.rateText }}</div>
				</div>
			</div>
		</div>
		<div class="dialog-bar" style="width: 200px;">
			<div id="cf-cost">{{ costText }}</div>
		</div>
		<div class="dialog-bar">
			<div id="cf-goods" class="goods-box">
				<div
					v-for="g in cfGoods"
					:key="g.key"
					:id="'cf-' + g.key"
					class="dress-item"
					:class="{ 'cf-tray-selected': tray.includes(g.key) }"
					@click="addToTray(g.key)"
				>
					<div
						class="jt-image dress-item-image"
						:style="{ backgroundImage: `url('${g.obj.image}')` }"
					>
						x{{ g.qty }}
					</div>
					<div class="expl dress-expl" v-html="g.explHtml"></div>
				</div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button
				id="cf-compose"
				:class="{ 'cf-composable': composable }"
				@click="compose"
			>
				{{ t('cfCompose') }}
			</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const tray = ref<string[]>([]);
const dictOutput = ref<string>('');
const rewards = ref<any[]>([]);
const costText = ref<string>('');
const composable = ref<boolean>(false);

const cfGoods = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const box = $data.box || {};
	const iGoods = leg.iGoods;
	if (!iGoods) return [];

	const list: any[] = [];
	for (const k of Object.keys(box)) {
		const obj = iGoods(k);
		if (!obj || !['PIX', 'PIY', 'PIZ'].includes(obj.group)) continue;
		const val = box[k];
		const qty = typeof val === 'number' ? val : val?.value || 0;
		if (qty <= 0) continue;

		let explHtml = `<div class="dress-item-title">${obj.name}</div>`;
		explHtml += `<div class="dress-item-group">${t('GROUP_' + obj.group)}</div>`;
		explHtml += `<div class="dress-item-expl">${obj.desc}</div>`;
		list.push({ key: k, obj, qty, explHtml });
	}
	list.sort((a, b) => (a.obj.name < b.obj.name ? -1 : 1));
	return list;
});

const trayItems = computed(() => {
	const leg = store.getLegacy();
	const iGoods = leg.iGoods;
	if (!iGoods) return [];
	return tray.value.map((k) => {
		const gd = iGoods(k);
		return { key: k, image: gd?.image || '' };
	});
});

function onOpen() {
	tray.value = [];
	dictOutput.value = '';
	rewards.value = [];
	costText.value = '';
	composable.value = false;
	nextTick(() => {
		if (typeof (globalThis as any).expl === 'function') {
			(globalThis as any).expl();
		}
	});
}

function addToTray(id: string) {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if (tray.value.length >= 6) {
		if (leg.fail) leg.fail(435);
		return;
	}
	const bd = $data.box && $data.box[id];
	const qty = bd && bd.value !== undefined ? bd.value : bd || 0;
	const countInTray = tray.value.filter((x) => x === id).length;
	if (qty - countInTray > 0) {
		tray.value.push(id);
		updateTrayEvaluation();
	} else {
		if (leg.fail) leg.fail(434);
	}
}

function removeFromTray(idx: number) {
	tray.value.splice(idx, 1);
	updateTrayEvaluation();
}

function updateTrayEvaluation() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	$data._tray = [...tray.value];

	rewards.value = [];
	costText.value = '';
	composable.value = false;

	if (!tray.value.length) {
		dictOutput.value = '';
		return;
	}

	const LEVEL: Record<string, number> = { WPC: 1, WPB: 2, WPA: 3 };
	let word = '';
	let level = 0;
	for (const item of tray.value) {
		word += item.slice(4);
		level += LEVEL[item.slice(1, 4)] || 0;
	}

	dictOutput.value = t('searching');
	if (leg.tryDict) {
		leg.tryDict(word, (res: any) => {
			let blend = false;
			if (res.error) {
				if (word.length === 3) {
					blend = true;
					dictOutput.value = t('cfBlend');
				} else {
					dictOutput.value = t('wpFail_' + res.error);
					return;
				}
			} else if (leg.processWord) {
				const $el = leg.processWord(res.word, res.mean, res.theme, (res.type || '').split(','));
				dictOutput.value = $el && $el.prop ? $el.prop('outerHTML') : String($el);
			}
			composable.value = true;
			fetchReward(word, level, blend);
		});
	}
}

async function fetchReward(word: string, level: number, blend: boolean) {
	const leg = store.getLegacy();
	try {
		const res = await fetch(
			`/cf/${encodeURIComponent(word)}?l=${level}&b=${blend ? '1' : ''}`
		);
		const data = await res.json();
		if (data.error) {
			if (leg.fail) leg.fail(data.error);
			return;
		}
		rewards.value = (data.data || []).map((item: any) => {
			const bd = leg.iGoods ? leg.iGoods(item.key) : { name: item.key, image: '' };
			const rateText =
				item.rate >= 1 ? t('cfRewAlways') : `${(item.rate * 100).toFixed(1)}%`;
			return {
				key: item.key,
				name: bd.name,
				image: bd.image,
				value: item.value,
				rateText,
			};
		});
		costText.value = `${t('cfCost')}: ${data.cost}${t('ping')}`;
	} catch (_e) {}
}

function compose() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if (!composable.value) {
		if (leg.fail) leg.fail(436);
		return;
	}
	store.showConfirm(t('cfSureCompose'), async () => {
		try {
			const body = new URLSearchParams({ tray: tray.value.join('|') });
			const res = await fetch('/cf', {
				method: 'POST',
				headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
				body: body.toString(),
			});
			const data = await res.json();
			if (data.error) {
				if (leg.fail) leg.fail(data.error);
				return;
			}
			if (leg.send) leg.send('refresh');
			store.showAlert(t('cfComposed'));
			if ($data.users && $data.users[$data.id]) {
				$data.users[$data.id].money = data.money;
			}
			$data.box = data.box;
			if (Array.isArray(data.gain)) {
				for (const g of data.gain) {
					store.queueObtain(g);
				}
			}
			if (leg.updateMe) leg.updateMe();
			store.notifyDataChanged();
			onOpen();
		} catch (_e) {}
	});
}
</script>
