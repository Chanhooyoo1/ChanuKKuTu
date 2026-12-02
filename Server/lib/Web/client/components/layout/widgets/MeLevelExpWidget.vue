<template>
	<div class="kk-me-level-widget" :class="{ 'is-compact': isCompact }" @click="handleOpenProfile">
		<div class="kk-me-level-head">
			<span class="my-level">{{ t('LEVEL') }} {{ me.level }}</span>
			<span class="kk-me-percent">{{ me.gaugePercent.toFixed(1) }}%</span>
		</div>
		<div class="kk-me-gauge-wrap">
			<div class="graph my-gauge">
				<div class="graph-bar" :style="{ width: me.gaugePercent + '%' }"></div>
			</div>
			<div class="bar-text my-gauge-text">{{ me.gaugeText }}</div>
			<div class="expl" style="width: initial;">
				<div
					id="my-gauge-expl"
					style="color: #CCCCCC; white-space: pre-line;"
					v-html="me.gaugeExpl"
				></div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from '../../../composables/useI18n';
import { useMeProfileData } from '../../../composables/useMeProfileData';
import { useLayoutStore } from '../../../stores/layoutStore';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const { t } = useI18n();
const layoutStore = useLayoutStore();
const { me, openMyProfile } = useMeProfileData();

const isCompact = computed<boolean>(() => Boolean(props.block.state.compact));

function handleOpenProfile(): void {
	if (layoutStore.editMode) return;
	openMyProfile();
}

onMounted(() => {
	if (typeof (globalThis as Record<string, unknown>).expl === 'function') {
		((globalThis as Record<string, unknown>).expl as () => void)();
	}
});
</script>
