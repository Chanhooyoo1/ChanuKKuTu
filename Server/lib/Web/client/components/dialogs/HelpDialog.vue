<template>
	<BaseDialog id="HelpDiag" :width="550" :height="400" :title="t('helpText')" @open="loaded = true">
		<iframe id="help-board" width="550" height="375" :src="loaded ? '/help' : ''"></iframe>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useI18n } from '../../composables/useI18n';

const { t } = useI18n();
const loaded = ref(false);
</script>
