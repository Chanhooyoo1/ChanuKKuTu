<template>
	<BaseDialog id="InjPickDiag" :width="220" :height="400" :title="t('pickInjeong')" @open="onOpen">
		<h4>{{ t('explInjPick') }}</h4>
		<div class="dialog-bar">
			<button id="injpick-all" @click="selectAll">{{ t('injpickAll') }}</button>
			<button id="injpick-no" @click="selectNone">{{ t('injpickNo') }}</button>
		</div>
		<div id="injpick-list" class="dialog-bar" style="height: 280px; overflow-y: scroll;">
			<div id="ko-pick-list" class="dialog-opt" style="width: 100%;">
				<div style="width: 100%; font-weight: bold; color: #000; text-align: center; font-size: 15px;">
					일반 주제
				</div>
				<div
					v-for="item in normalThemes"
					:key="item"
					style="float: left; width: 100%;"
				>
					<input
						:id="'ko-pick-' + item"
						v-model="selectedMap[item]"
						type="checkbox"
						style="width: auto;"
					/>
					<label :for="'ko-pick-' + item">{{ t('theme_' + item) }}</label>
				</div>
				<div
					v-show="injeongEnabled"
					class="ij-ext"
					style="width: 100%; font-weight: bold; color: #000; text-align: center; font-size: 15px;"
				>
					어인정 주제
				</div>
				<div
					v-for="item in injeongThemes"
					v-show="injeongEnabled"
					:key="'ij-' + item"
					class="ij-ext"
					style="float: left; width: 100%;"
				>
					<input
						:id="'ko-pick-' + item"
						v-model="selectedMap[item]"
						type="checkbox"
						style="width: auto;"
					/>
					<label :for="'ko-pick-' + item">{{ t('theme_' + item) }}</label>
				</div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="injpick-ok" @click="confirm">{{ t('OK') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { reactive, computed } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';
import { getInitMeta } from '../../composables/useInitMeta';

const store = useDialogStore();
const { t } = useI18n();

const selectedMap = reactive<Record<string, boolean>>({});

const normalThemes = computed(() => {
	const meta = getInitMeta();
	const except = meta.IJP_EXCEPT || [];
	return (meta.KO_THEME || []).filter((item) => !except.includes(item));
});

const injeongThemes = computed(() => {
	const meta = getInitMeta();
	const except = meta.IJP_EXCEPT || [];
	return (meta.KO_INJEONG || []).filter((item) => !except.includes(item));
});

const injeongEnabled = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	return Boolean($data._roomInjeongChecked);
});

function onOpen() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const picked: string[] = Array.isArray($data._injpick) ? $data._injpick : [];
	for (const k of Object.keys(selectedMap)) delete selectedMap[k];
	for (const item of normalThemes.value) {
		selectedMap[item] = picked.includes(item);
	}
	if (injeongEnabled.value) {
		for (const item of injeongThemes.value) {
			selectedMap[item] = picked.includes(item);
		}
	}
}

function selectAll() {
	for (const item of normalThemes.value) selectedMap[item] = true;
	if (injeongEnabled.value) {
		for (const item of injeongThemes.value) selectedMap[item] = true;
	}
}

function selectNone() {
	for (const k of Object.keys(selectedMap)) selectedMap[k] = false;
}

function confirm() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const list: string[] = [];
	for (const item of normalThemes.value) {
		if (selectedMap[item]) list.push(item);
	}
	if (injeongEnabled.value) {
		for (const item of injeongThemes.value) {
			if (selectedMap[item]) list.push(item);
		}
	}
	$data._injpick = list;
	store.hideDialog('InjPickDiag');
}
</script>
