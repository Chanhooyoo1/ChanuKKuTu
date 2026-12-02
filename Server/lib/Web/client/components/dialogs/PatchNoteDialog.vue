<template>
	<BaseDialog id="PatchNoteDiag" :width="640" :height="480" title="패치노트" @open="loaded = true">
		<iframe
			id="patchnote-board"
			width="640"
			height="455"
			style="border: 0; background: transparent;"
			:src="loaded ? '/kkutu_bulletin.html' : ''"
		></iframe>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';

const loaded = ref(false);
</script>
