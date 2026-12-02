<template>
	<BaseDialog id="ChatLogDiag" :width="350" :height="500" :title="t('chatLog')">
		<div id="chat-log-board" style="height: 475px; font-size: 11px; overflow-y: scroll;"></div>
	</BaseDialog>
</template>

<script setup lang="ts">
import BaseDialog from '../common/BaseDialog.vue';
import { useI18n } from '../../composables/useI18n';

const { t } = useI18n();
</script>
