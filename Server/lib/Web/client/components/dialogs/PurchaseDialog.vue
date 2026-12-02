<template>
	<BaseDialog id="PurchaseDiag" :width="300" :height="310" :title="t('purchase')">
		<div class="dialog-bar">
			<h4>{{ t('pingBefore') }}</h4>
			<h4 id="purchase-ping-before" class="dialog-bar-value purchase-ping">
				{{ info.pingBeforeText }}
			</h4>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('pingCost') }}</h4>
			<h4 id="purchase-ping-cost" class="dialog-bar-value purchase-ping">
				{{ info.pingCostText }}
			</h4>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('pingAfter') }}</h4>
			<h4
				id="purchase-ping-after"
				class="dialog-bar-value purchase-ping"
				:class="{ 'purchase-not-enough': info.notEnough }"
			>
				{{ info.pingAfterText }}
			</h4>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('moremiAfter') }}</h4>
			<MoremiAvatar
				id="moremi-after"
				:equip="info.previewEquip"
				customStyle="float: left; width: 100px; height: 100px;"
			/>
		</div>
		<div class="dialog-bar">
			<h4 id="purchase-item-name" style="width: 100%; font-weight: bold;" v-html="info.itemName"></h4>
		</div>
		<div class="dialog-bar">
			<h4 id="purchase-item-desc" style="width: 100%;" v-html="info.itemDesc"></h4>
		</div>
		<div class="dialog-bar tail-button">
			<button id="purchase-no" @click="store.hideDialog('PurchaseDiag')">{{ t('NO') }}</button>
			<button id="purchase-ok" :disabled="info.notEnough" @click="confirmPurchase">
				{{ t('OK') }}
			</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import MoremiAvatar from '../common/MoremiAvatar.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';
import { apiPost } from '../../composables/useApi';

const store = useDialogStore();
const { t } = useI18n();

const info = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const L = (globalThis as any).L || {};
	const id = $data._sgood;
	const obj = ($data.shop && $data.shop[id]) || null;
	const my = ($data.users && $data.users[$data.id]) || null;
	const commify = leg.commify || ((v: any) => String(v));

	if (!id || !obj || !my) {
		return {
			id: '',
			pingBeforeText: '-',
			pingCostText: '-',
			pingAfterText: '-',
			notEnough: true,
			itemName: '',
			itemDesc: '',
			previewEquip: {},
		};
	}

	const ping = Number(my.money) || 0;
	const cost = Number(obj.cost) || 0;
	const after = ping - cost;
	const notEnough = after < 0;
	let spt = t('surePurchase');
	if ($data.box && $data.box[id]) {
		spt = `${t('alreadyGot')} ${spt}`;
	}

	const ceq: Record<string, any> = { ...(my.equip || {}) };
	const part = obj.group === 'Mhand' ? 'Mlhand' : obj.group;
	ceq[part] = id;

	return {
		id,
		pingBeforeText: `${commify(ping)}${t('ping')}`,
		pingCostText: `${commify(cost)}${t('ping')}`,
		pingAfterText: `${commify(after)}${t('ping')}`,
		notEnough,
		itemName: L[id] ? L[id][0] : id,
		itemDesc: notEnough ? t('notEnoughMoney') : spt,
		previewEquip: ceq,
	};
});

async function confirmPurchase() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const id = $data._sgood;
	if (!id) return;

	store.hideDialog('PurchaseDiag');
	try {
		const data = await apiPost(`/buy/${encodeURIComponent(id)}`);
		if (data.error) {
			if (leg.fail) leg.fail(data.error);
			return;
		}
		store.showAlert(t('purchased'));
		const my = $data.users && $data.users[$data.id];
		if (my) {
			my.money = data.money;
			my.box = data.box;
		}
		$data.box = data.box;
		if (leg.send) leg.send('refresh');
		if (leg.updateMe) leg.updateMe();
		store.notifyDataChanged();
	} catch (_e) {}
}
</script>
