<template>
	<div class="kk-me-record-widget" @click="handleOpenProfile">
		<div v-if="showWinRate" class="kk-me-stat-row">
			<span class="kk-me-stat-label">전적</span>
			<span class="my-stat-record kk-me-stat-value" v-html="me.recordText"></span>
		</div>
		<div class="kk-me-stat-row">
			<span class="kk-me-stat-label">보유 재화</span>
			<span class="my-stat-ping kk-me-stat-value" v-html="me.pingText"></span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useMeProfileData } from '../../../composables/useMeProfileData';
import { useLayoutStore } from '../../../stores/layoutStore';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const layoutStore = useLayoutStore();
const { me, openMyProfile } = useMeProfileData();

const showWinRate = computed<boolean>(() => props.block.state.showWinRate !== false);

function handleOpenProfile(): void {
	if (layoutStore.editMode) return;
	openMyProfile();
}
</script>
