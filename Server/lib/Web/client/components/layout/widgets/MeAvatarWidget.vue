<template>
	<div class="kk-me-avatar-widget" @click="handleOpenProfile">
		<MoremiAvatar :equip="me.equip" class="my-image kk-me-avatar-canvas" />
		<div v-if="showEquipBadge" class="kk-me-avatar-name ellipse">
			<div class="jt-image my-stat-level kk-me-lv-icon" :style="me.levelStyle"></div>
			<span>{{ me.name || '-' }}</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import MoremiAvatar from '../../common/MoremiAvatar.vue';
import { useMeProfileData } from '../../../composables/useMeProfileData';
import { useLayoutStore } from '../../../stores/layoutStore';
import type { BlockEntity } from '../../../layout/layoutTypes';

const props = defineProps<{
	block: BlockEntity;
}>();

const layoutStore = useLayoutStore();
const { me, openMyProfile } = useMeProfileData();

const showEquipBadge = computed<boolean>(() => props.block.state.showEquipBadge !== false);

function handleOpenProfile(): void {
	if (layoutStore.editMode) return;
	openMyProfile();
}
</script>
