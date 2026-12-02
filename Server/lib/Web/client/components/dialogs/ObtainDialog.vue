<template>
	<BaseDialog id="ObtainDiag" :width="300" :height="200" :title="t('notice')" :noClose="true">
		<div class="dialog-bar">
			<h4 style="width: 100%;">{{ t('obtained') }}!</h4>
		</div>
		<div
			id="obtain-image"
			class="jt-image"
			style="margin-left: 110px; width: 80px; height: 80px;"
			:style="{ backgroundImage: itemImage ? `url(${itemImage})` : '' }"
		></div>
		<div id="obtain-name" class="dialog-bar" style="text-align: center;" v-html="itemName"></div>
		<div class="dialog-bar tail-button">
			<button id="obtain-ok" @click="store.nextObtain()">{{ t('OK') }}</button>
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

const itemImage = computed(() => {
	if (!store.currentObtain) return '';
	const leg = store.getLegacy();
	return leg.iImage ? leg.iImage(store.currentObtain.key) : '';
});

const itemName = computed(() => {
	if (!store.currentObtain) return '';
	const leg = store.getLegacy();
	return leg.iName ? leg.iName(store.currentObtain.key) : store.currentObtain.key;
});
</script>
