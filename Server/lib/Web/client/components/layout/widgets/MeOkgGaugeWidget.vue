<template>
	<div class="kk-me-okg-widget" @click="handleOpenProfile">
		<div class="kk-me-okg-wrap">
			<div class="graph my-okg">
				<div class="graph-bar" :style="{ width: me.okgPercent + '%' }"></div>
			</div>
			<div class="bar-text my-okg-text">{{ me.okgText }}</div>
			<div v-if="showTooltip" class="expl" style="width: initial;">
				<div style="color: #CCCCCC;" v-html="t('okgExpl')"></div>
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

const showTooltip = computed<boolean>(() => props.block.state.showTooltip !== false);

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
