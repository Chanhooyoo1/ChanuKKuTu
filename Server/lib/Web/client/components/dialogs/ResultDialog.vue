<template>
	<BaseDialog id="ResultDiag" :width="400" :height="420" :title="t('gameResult')" :noClose="true">
		<div class="result-board"></div>
		<div class="result-me">
			<div class="result-me-score"></div>
			<div class="result-me-money"></div>
			<div class="result-me-level">
				<div class="result-me-level-head">{{ t('LEVEL') }}</div>
				<div class="result-me-level-body"></div>
			</div>
			<div class="graph result-me-gauge">
				<div class="graph-bar result-me-before-bar" style="width: 0%;"></div>
				<div class="graph-bar result-me-current-bar" style="width: 0%;"></div>
				<div class="graph-bar result-me-bonus-bar" style="width: 0%;"></div>
			</div>
			<div class="result-me-score-text"></div>
			<div class="expl result-me-expl" style="width: initial;"></div>
		</div>
		<div class="dialog-bar tail-button">
			<button id="result-ok" @click="onOk">{{ t('OK') }}</button>
			<button id="result-save" @click="onSave">{{ t('saveReplay') }}</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

function onOk() {
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data._resultPage === 1 && $data._resultRank) {
		if (leg.drawRanking) {
			leg.drawRanking($data._resultRank[$data.id]);
			return;
		}
	}
	if ($data.practicing) {
		if ($data.room) $data.room.gaming = true;
		if (leg.send) leg.send('leave');
	}
	$data.resulting = false;
	store.hideDialog('ResultDiag');
	delete $data._replay;
	delete $data._resultRank;
	if (leg.$stage?.box?.room) leg.$stage.box.room.height(360);
	if (leg.playBGM) leg.playBGM('lobby');
	if (leg.forkChat) leg.forkChat();
	if (leg.updateUI) leg.updateUI();
	store.notifyDataChanged();
}

function onSave() {
	const leg = store.getLegacy();
	const $rec = leg.$rec;
	if (!$rec) return;
	const date = new Date($rec.time);
	const blob = new Blob([JSON.stringify($rec)], { type: 'text/plain' });
	const url = URL.createObjectURL(blob);
	const fileName =
		'KKuTu' +
		`${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()} ${date.getHours()}-${date.getMinutes()}-${date.getSeconds()}.lkt`;
	const a = document.createElement('a');
	a.download = fileName;
	a.href = url;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
}
</script>
