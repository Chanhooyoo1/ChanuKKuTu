<template>
	<BaseDialog id="WardrobeDiag" :width="660" :height="340" :title="t('wardrobe')" @open="loadSlots">
		<div id="wardrobe-grid">
			<div
				v-for="(slot, wi) in slots"
				:key="wi"
				class="wardrobe-slot"
				:class="{ selected: selectedSlot === wi }"
				:data-index="wi"
				@click="selectedSlot = wi"
			>
				<MoremiAvatar
					v-if="slot && slot.equip"
					:key="wi + ':' + (slot.time || 0)"
					:equip="slot.equip"
					class="wardrobe-view"
					customStyle="width: 92px; height: 92px;"
				/>
				<div v-else class="moremi wardrobe-view" style="width: 92px; height: 92px;"></div>
				<div class="wardrobe-meta">
					<div class="wardrobe-label">{{ wi + 1 }}번 슬롯</div>
					<div class="wardrobe-actions">
						<button
							type="button"
							class="wardrobe-save-slot"
							:data-index="wi"
							@click.stop="saveSlot(wi)"
						>
							저장
						</button>
						<button
							type="button"
							class="wardrobe-load"
							:data-index="wi"
							:disabled="!slot || !slot.equip"
							@click.stop="applySlot(wi)"
						>
							불러오기
						</button>
						<button
							type="button"
							class="wardrobe-delete"
							:data-index="wi"
							:disabled="!slot || !slot.equip"
							@click.stop="deleteSlot(wi)"
						>
							삭제
						</button>
					</div>
				</div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="wardrobe-save" @click="onOk">{{ t('OK') }}</button>
			<button id="wardrobe-close" @click="store.hideDialog('WardrobeDiag')">
				{{ t('wardrobeClose') }}
			</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import MoremiAvatar from '../common/MoremiAvatar.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';
import { apiPost } from '../../composables/useApi';

const store = useDialogStore();
const { t } = useI18n();

const slots = ref<Array<{ equip?: Record<string, string>; time?: number } | null>>([
	null,
	null,
	null,
	null,
	null,
]);
const selectedSlot = ref<number>(-1);

function getStorageKey() {
	const leg = store.getLegacy();
	return `wardrobe_${leg.$data?.id || ''}`;
}

function loadSlots() {
	try {
		const raw = JSON.parse(localStorage.getItem(getStorageKey()) || '[]');
		const arr = Array.isArray(raw) ? raw.slice(0, 5) : [];
		while (arr.length < 5) arr.push(null);
		slots.value = arr;
	} catch (_e) {
		slots.value = [null, null, null, null, null];
	}
}

function persistSlots() {
	localStorage.setItem(getStorageKey(), JSON.stringify(slots.value));
}

function saveSlot(idx: number) {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const my = $data.users && $data.users[$data.id];
	if (!my) return;

	store.showConfirm(`${idx + 1}번 슬롯에 현재 코디를 저장할까요?`, () => {
		slots.value[idx] = {
			equip: JSON.parse(JSON.stringify(my.equip || {})),
			time: Date.now(),
		};
		persistSlots();
	});
}

function deleteSlot(idx: number) {
	if (!slots.value[idx] || !slots.value[idx]?.equip) return;
	store.showConfirm(t('confirmDelete'), () => {
		slots.value[idx] = null;
		persistSlots();
	});
}

function applySlot(idx: number) {
	const slot = slots.value[idx];
	if (!slot || !slot.equip) {
		store.showAlert(t('wardrobeEmpty'));
		return;
	}
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const my = $data.users && $data.users[$data.id];
	if (!my) return;

	store.showConfirm(t('confirmLoad'), () => {
		const rawSaved = slot.equip || {};
		const current: Record<string, string> = { ...(my.equip || {}) };
		const owned: Record<string, boolean> = {};
		const saved: Record<string, string> = {};
		let hasMissingItem = false;

		for (const [itemId, rawVal] of Object.entries($data.box || {})) {
			const qty =
				typeof rawVal === 'object' && rawVal !== null
					? Number((rawVal as Record<string, unknown>).value ?? 0)
					: Number(rawVal ?? 0);
			if (qty > 0) owned[itemId] = true;
		}
		for (const part of Object.keys(current)) {
			if (current[part]) owned[current[part]] = true;
		}
		for (const part of Object.keys(rawSaved)) {
			const targetId = rawSaved[part];
			if (!targetId) continue;
			if (!owned[targetId]) {
				hasMissingItem = true;
				continue;
			}
			saved[part] = targetId;
		}

		if (hasMissingItem) {
			store.showConfirm(t('notItem'), () => {
				runApply(current, saved);
			});
			return;
		}
		runApply(current, saved);
	});
}

async function runApply(current: Record<string, string>, savedEquip: Record<string, string>) {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const my = $data.users && $data.users[$data.id];
	const ops: Array<{ itemId: string; part: string }> = [];

	for (const part of Object.keys(current)) {
		const curId = current[part];
		const targetId = savedEquip[part];
		if (!curId || curId === targetId) continue;
		if (!targetId) {
			ops.push({ itemId: curId, part });
		}
	}
	for (const part of Object.keys(savedEquip)) {
		const targetId = savedEquip[part];
		const curId = current[part];
		if (!targetId || curId === targetId) continue;
		ops.push({ itemId: targetId, part });
	}

	for (const op of ops) {
		const payload: Record<string, string> = {};
		if (op.part === 'Mlhand') payload.isLeft = 'true';
		else if (op.part === 'Mrhand') payload.isLeft = 'false';

		try {
			const data = await apiPost(`/equip/${encodeURIComponent(op.itemId)}`, payload);
			if (data.error) {
				store.showAlert(`코디 적용 실패: ${t('error_' + data.error) || '#' + data.error}`);
				continue;
			}
			$data.box = data.box;
			if (my) my.equip = data.equip;
		} catch (_e) {}
	}

	if (leg.send) leg.send('refresh');
	store.notifyDataChanged();
	store.showConfirm(t('loaded'), () => {
		location.reload();
	});
}

function onOk() {
	store.hideDialog('WardrobeDiag');
	store.showAlert(t('wardrobeSaved'));
}
</script>
