<template>
	<BaseDialog id="KickVoteDiag" :width="300" :height="160" :title="t('kickVote')">
		<div id="kick-vote-text" class="dialog-bar" style="text-align: center;">
			{{ kickText }}
		</div>
		<div class="dialog-bar" style="text-align: center;">{{ t('kickVoteNotice') }}</div>
		<div class="dialog-bar">
			<div class="graph kick-vote-time">
				<div class="graph-bar" :style="{ width: barWidth + 'px' }"></div>
			</div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="kick-vote-no" @click="store.submitKickVote(false)">{{ t('disagree') }}</button>
			<button id="kick-vote-yes" @click="store.submitKickVote(true)">{{ t('agree') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const kickText = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const target = ($data.users && $data.users[store.kickTargetId]) || $data._kickTarget;
	const op = target && target.profile ? target.profile : {};
	return (op.title || op.name || '') + t('kickVoteText');
});

const barWidth = computed(() => {
	return Math.max(0, (store.kickTime / store.kickMaxTime) * 300);
});
</script>
