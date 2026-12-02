<template>
	<BaseDialog id="SpeedquizPickDiag" :width="200" :height="300" :title="t('pickSpeedquizTopic')" @open="onOpen">
		<h4>{{ t('explSpeedquizPick') }}</h4>
		<div class="dialog-bar">
			<button id="speedquizpick-all" @click="selectAll">{{ t('injpickAll') }}</button>
			<button id="speedquizpick-no" @click="selectNone">{{ t('injpickNo') }}</button>
		</div>
		<div id="speedquizpick-list" class="dialog-bar" style="height: 180px; overflow-y: scroll;">
			<div v-for="item in topics" :key="item" style="float: left; width: 100%;">
				<input
					:id="'speedquiz-pick-' + item"
					v-model="selectedMap[item]"
					type="checkbox"
					style="width: auto;"
				/>
				<label :for="'speedquiz-pick-' + item">{{ t('speedquiz_' + item) }}</label>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="speedquizpick-ok" @click="confirm">{{ t('OK') }}</button>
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
const topics = computed(() => getInitMeta().SPEEDQUIZ_TOPIC || []);

function onOpen() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const picked: string[] = Array.isArray($data._speedquizpick) ? $data._speedquizpick : [];
	for (const k of Object.keys(selectedMap)) delete selectedMap[k];
	for (const item of topics.value) {
		selectedMap[item] = picked.includes(item);
	}
}

function selectAll() {
	for (const item of topics.value) selectedMap[item] = true;
}

function selectNone() {
	for (const item of topics.value) selectedMap[item] = false;
}

function confirm() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const list = topics.value.filter((item) => selectedMap[item]);
	$data._speedquizpick = list;
	if (leg.send) {
		leg.send('room', { opts: { speedquizpick: list } });
	}
	store.hideDialog('SpeedquizPickDiag');
}
</script>
