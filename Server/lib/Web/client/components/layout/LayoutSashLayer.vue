<template>
	<div
		v-if="!layoutStore.projection.isResponsiveFallback && sashes.length > 0"
		class="kk-sash-layer"
	>
		<div
			v-for="sash in sashes"
			:key="sash.sashKey"
			class="kk-sash-handle"
			:class="{
				'is-row': sash.direction === 'row',
				'is-col': sash.direction === 'col',
				'is-active': isSashActive(sash),
				'is-edit-mode': layoutStore.editMode,
			}"
			:style="{
				left: `${sash.rect.x}px`,
				top: `${sash.rect.y}px`,
				width: `${sash.rect.width}px`,
				height: `${sash.rect.height}px`,
			}"
			role="separator"
			:aria-orientation="sash.direction === 'row' ? 'vertical' : 'horizontal'"
			data-drag-scope="tier1-sash"
			:data-drag-id="sash.splitNodeId"
			:data-gutter-index="sash.gutterIndex"
			title="드래그하여 크기 조절 (Alt: 미세 조절) · 더블 클릭하여 1:1 초기화"
			@dblclick.stop="handleResetPairRatios(sash)"
		>
			<span class="kk-sash-grip"></span>
		</div>

		<div
			v-if="sashTooltip"
			class="kk-sash-ratio-tooltip"
			:class="{ 'is-snapped': sashTooltip.snappedPercent !== null }"
			:style="sashTooltip.style"
			aria-hidden="true"
		>
			<i
				v-if="sashTooltip.snappedPercent !== null"
				class="mgc_magnet_line kk-snap-icon"
			></i>
			<span>{{ sashTooltip.label }}</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useLayoutStore } from '../../stores/layoutStore';
import type { LayoutNode, ProjectedSashBar, SplitNode } from '../../layout/layoutTypes';

interface SashTooltipModel {
	label: string;
	snappedPercent: number | null;
	style: {
		left: string;
		top: string;
	};
}

const layoutStore = useLayoutStore();

const sashes = computed<readonly ProjectedSashBar[]>(() => layoutStore.projection.sashes);

const sashTooltip = computed<SashTooltipModel | null>(() => {
	const session = layoutStore.activeSession;
	if (session.status !== 'active-tier1-sash') return null;

	const leftPct = (session.currentLeftRatio * 100).toFixed(1);
	const rightPct = (session.currentRightRatio * 100).toFixed(1);
	const label =
		session.snappedPercent !== null
			? `${session.snappedPercent}% 스냅`
			: `${leftPct}% / ${rightPct}%`;

	return {
		label,
		snappedPercent: session.snappedPercent,
		style: {
			left: `${Math.round(session.pointerClientX + 14)}px`,
			top: `${Math.round(session.pointerClientY - 18)}px`,
		},
	};
});

function isSashActive(sash: ProjectedSashBar): boolean {
	const session = layoutStore.activeSession;
	return (
		session.status === 'active-tier1-sash' &&
		session.splitNodeId === sash.splitNodeId &&
		session.gutterIndex === sash.gutterIndex
	);
}

function findSplitNodeById(node: LayoutNode, splitNodeId: string): SplitNode | null {
	if (node.type === 'leaf') return null;
	if (node.id === splitNodeId) return node;
	for (const child of node.children) {
		const found = findSplitNodeById(child, splitNodeId);
		if (found) return found;
	}
	return null;
}

function handleResetPairRatios(sash: ProjectedSashBar): void {
	const scene = layoutStore.currentScene;
	const root = layoutStore.workspace.scenes[scene].root;
	const splitNode = findSplitNodeById(root, sash.splitNodeId);
	if (!splitNode) return;
	if (sash.gutterIndex < 0 || sash.gutterIndex >= splitNode.sizes.length - 1) return;

	const leftRatio = splitNode.sizes[sash.gutterIndex];
	const rightRatio = splitNode.sizes[sash.gutterIndex + 1];
	const equalHalf = (leftRatio + rightRatio) / 2;
	const deltaRatio = equalHalf - leftRatio;

	layoutStore.applyLiveOuterSashResize(
		sash.splitNodeId,
		sash.gutterIndex,
		splitNode.sizes,
		deltaRatio,
		0.05,
		0.05
	);
	layoutStore.commitResizeEnd();
}
</script>
