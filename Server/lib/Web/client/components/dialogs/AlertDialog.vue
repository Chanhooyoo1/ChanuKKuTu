<template>
	<BaseDialog id="AlertDiag" :width="300" :height="150" :title="t('alert')" :noClose="true">
		<div
			id="alert-text"
			class="dialog-bar"
			style="text-align: center; height: 90px; padding: 10px; overflow-y: auto; white-space: pre-wrap; word-break: break-word; box-sizing: border-box;"
			v-html="store.alertMessage"
		></div>
		<div
			class="dialog-bar tail-button"
			style="position: absolute; bottom: 10px; right: 10px; width: calc(100% - 20px);"
		>
			<button
				v-show="store.alertIsConfirm"
				id="alert-cancel"
				style="margin-right: 10px;"
				@click="store.resolveAlert(false)"
			>
				{{ t('NO') }}
			</button>
			<button id="alert-ok" @click="store.resolveAlert(true)">
				{{ t('OK') }}
			</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();
</script>
