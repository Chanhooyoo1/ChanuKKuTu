<template>
	<div ref="container" class="moremi" :style="customStyle"></div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useDialogStore } from '../../stores/dialogStore';

const props = defineProps<{
	equip?: Record<string, any>;
	customStyle?: string | Record<string, string>;
}>();

const container = ref<HTMLElement | null>(null);
const store = useDialogStore();

function render() {
	if (!container.value) return;
	const leg = store.getLegacy();
	if (leg.renderMoremi) {
		leg.renderMoremi(container.value, props.equip || {});
	}
}

watch(() => props.equip, render, { deep: true });
watch(() => store.dataVersion, render);
onMounted(render);
</script>
