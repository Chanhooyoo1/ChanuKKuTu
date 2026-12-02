<template>
	<div
		v-if="overlayState"
		class="kk-drop-overlay-layer"
		aria-hidden="true"
	>
		<div
			class="kk-drop-preview-box"
			:class="{
				'is-allowed': overlayState.canDrop,
				'is-blocked': !overlayState.canDrop,
				'is-center': overlayState.zone === 'center',
			}"
			:style="overlayState.boxStyle"
		>
			<div class="kk-drop-preview-pill">
				<i :class="overlayState.iconClass"></i>
				<span>{{ overlayState.label }}</span>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLayoutStore } from '../../stores/layoutStore';
import type { DropZone5 } from '../../layout/layoutTypes';

interface DropOverlayViewModel {
	canDrop: boolean;
	zone: DropZone5;
	label: string;
	iconClass: string;
	boxStyle: {
		left: string;
		top: string;
		width: string;
		height: string;
	};
}

const layoutStore = useLayoutStore();

function resolveZoneMeta(
	zone: DropZone5,
	canDrop: boolean,
	allowTabStacking: boolean
): { label: string; iconClass: string } {
	if (!canDrop) {
		return {
			label: '최소 크기 부족 · 배치 불가',
			iconClass: 'mgc_forbid_circle_line',
		};
	}
	if (zone === 'top') {
		return { label: '위쪽으로 분할', iconClass: 'mgc_layout_top_line' };
	}
	if (zone === 'bottom') {
		return { label: '아래쪽으로 분할', iconClass: 'mgc_layout_bottom_line' };
	}
	if (zone === 'left') {
		return { label: '왼쪽으로 분할', iconClass: 'mgc_layout_left_line' };
	}
	if (zone === 'right') {
		return { label: '오른쪽으로 분할', iconClass: 'mgc_layout_right_line' };
	}
	return allowTabStacking
		? { label: '탭으로 합치기', iconClass: 'mgc_folder_2_line' }
		: { label: '위치 맞교환', iconClass: 'mgc_transfer_line' };
}

const overlayState = computed<DropOverlayViewModel | null>(() => {
	const session = layoutStore.activeSession;
	if (
		session.status !== 'active-tier1-panel' ||
		!session.previewRect ||
		!session.zone
	) {
		return null;
	}

	const meta = resolveZoneMeta(
		session.zone,
		session.canDrop,
		layoutStore.allowTabStacking
	);
	const r = session.previewRect;

	return {
		canDrop: session.canDrop,
		zone: session.zone,
		label: meta.label,
		iconClass: meta.iconClass,
		boxStyle: {
			left: `${r.x}px`,
			top: `${r.y}px`,
			width: `${r.width}px`,
			height: `${r.height}px`,
		},
	};
});
</script>
