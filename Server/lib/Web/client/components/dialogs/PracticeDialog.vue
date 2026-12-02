<template>
	<BaseDialog id="PracticeDiag" :width="300" :height="135" :title="dialogTitle" @open="onOpen">
		<div class="dialog-bar">
			<h4>{{ t('selectLevel') }}</h4>
			<select id="practice-level" v-model="level">
				<option :value="0">{{ t('aiLevel0') }}</option>
				<option :value="1">{{ t('aiLevel1') }}</option>
				<option :value="3">{{ t('aiLevel3') }}</option>
				<option :value="4">{{ t('aiLevel4') }}</option>
				<option :value="5">{{ t('aiLevel5') }}</option>
			</select>
		</div>
		<div class="dialog-bar">
			<h4>{{ t('team') }}</h4>
			<select id="ai-team" v-model="team" :disabled="!isRobotMode">
				<option :value="0">{{ t('teamSolo') }}</option>
				<option :value="1">A</option>
				<option :value="2">B</option>
				<option :value="3">C</option>
				<option :value="4">D</option>
			</select>
		</div>
		<div class="dialog-bar tail-button">
			<button id="practice-ok" @click="submit">{{ t('OK') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const level = ref<number>(4);
const team = ref<number>(0);
const isRobotMode = ref<boolean>(false);

const dialogTitle = computed(() => (isRobotMode.value ? t('robot') : t('practice')));

function onOpen() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	isRobotMode.value = $data._practiceMode === 'robot';
	if (!isRobotMode.value) {
		team.value = 0;
	}
}

function submit() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	store.hideDialog('PracticeDiag');
	if (isRobotMode.value) {
		if (leg.send) leg.send('setAI', { target: $data._profiled, level: level.value, team: team.value });
	} else {
		if (leg.send) leg.send('practice', { level: level.value });
	}
}
</script>
