import type {
	BlockColumn,
	BlockDragBoundaryMode,
	BlockDropTarget,
	BlockEntity,
	BlockId,
	BlockRow,
	CustomPanelId,
	CustomPanelMeta,
	DropZone5,
	FlowBoardInnerLayout,
	GridBlockPlacement,
	IntegerRect,
	LayoutNode,
	LayoutWorkspaceV2,
	LeafNode,
	MinSizeBox,
	PanelInnerLayout,
	PanelInstanceId,
	ProjectedLeafSlot,
	ProjectedPanelMountStyle,
	ProjectedSashBar,
	SceneGeometryProjection,
	SceneId,
	SplitDirection,
	SplitNode,
} from './layoutTypes';
import {
	BUILTIN_PANEL_IDS,
	GLOBAL_WIDGET_REGISTRY,
	resolvePanelDescriptor,
} from './registries';

export const OUTER_GUTTER_PX = 6;
export const PANEL_HEADER_HEIGHT_PX = 40;
export const PANEL_BODY_PADDING_PX = 12;
export const RESPONSIVE_FALLBACK_BREAKPOINT_PX = 768;
export const WRAP_HYSTERESIS_PX = 24;
export const DEFAULT_BLOCK_BOUNDARY_MODE: BlockDragBoundaryMode = 'confined-to-panel';

let deterministicCounter = 0;

export function createLayoutUid(prefix: string): string {
	deterministicCounter = (deterministicCounter + 1) % 1_000_000;
	const rand = Math.random().toString(36).slice(2, 8);
	return `${prefix}_${Date.now().toString(36)}_${deterministicCounter.toString(36)}_${rand}`;
}

export function normalizeRatios(rawRatios: readonly number[], expectedLength: number): number[] {
	if (expectedLength <= 0) return [];
	if (expectedLength === 1) return [1];

	const minFloor = Math.min(0.01, 0.5 / expectedLength);
	const cleaned: number[] = [];
	let sum = 0;

	for (let i = 0; i < expectedLength; i++) {
		const candidate = rawRatios[i];
		const safe =
			typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0.0001
				? candidate
				: 1 / expectedLength;
		cleaned.push(safe);
		sum += safe;
	}

	if (sum <= 0 || !Number.isFinite(sum)) {
		const uniform = 1 / expectedLength;
		const fallback = new Array<number>(expectedLength).fill(uniform);
		let acc = 0;
		for (let i = 0; i < expectedLength - 1; i++) {
			acc += fallback[i];
		}
		fallback[expectedLength - 1] = 1 - acc;
		return fallback;
	}

	const normalized: number[] = [];
	let runningSum = 0;
	const maxPrefixSum = 1 - minFloor;

	for (let i = 0; i < expectedLength - 1; i++) {
		const ratio = Math.max(minFloor, Math.min(maxPrefixSum, cleaned[i] / sum));
		normalized.push(ratio);
		runningSum += ratio;
	}

	if (runningSum > maxPrefixSum) {
		const scale = maxPrefixSum / runningSum;
		runningSum = 0;
		for (let i = 0; i < normalized.length; i++) {
			normalized[i] = normalized[i] * scale;
			runningSum += normalized[i];
		}
	}

	normalized.push(1 - runningSum);
	return normalized;
}

export function normalizeOuterTree(
	node: LayoutNode,
	validPanelsInScene: ReadonlySet<PanelInstanceId>,
	seenPanelsOut?: Set<PanelInstanceId>
): LayoutNode | null {
	const seen = seenPanelsOut ?? new Set<PanelInstanceId>();

	if (node.type === 'leaf') {
		const deduplicatedTabs: PanelInstanceId[] = [];
		for (const panelId of node.tabs) {
			if (validPanelsInScene.has(panelId) && !seen.has(panelId)) {
				seen.add(panelId);
				deduplicatedTabs.push(panelId);
			}
		}
		if (deduplicatedTabs.length === 0) {
			return null;
		}
		const activeTab = deduplicatedTabs.includes(node.activeTab)
			? node.activeTab
			: deduplicatedTabs[0];
		return {
			id: node.id || createLayoutUid('leaf'),
			type: 'leaf',
			tabs: deduplicatedTabs,
			activeTab,
			locked: Boolean(node.locked),
		};
	}

	const survivingChildren: LayoutNode[] = [];
	const survivingWeights: number[] = [];

	for (let i = 0; i < node.children.length; i++) {
		const child = node.children[i];
		const rawWeight =
			typeof node.sizes[i] === 'number' && Number.isFinite(node.sizes[i]) && node.sizes[i] > 0
				? node.sizes[i]
				: 1;
		const normalizedChild = normalizeOuterTree(child, validPanelsInScene, seen);
		if (!normalizedChild) continue;

		if (normalizedChild.type === 'split' && normalizedChild.direction === node.direction) {
			for (let j = 0; j < normalizedChild.children.length; j++) {
				survivingChildren.push(normalizedChild.children[j]);
				survivingWeights.push(rawWeight * normalizedChild.sizes[j]);
			}
		} else {
			survivingChildren.push(normalizedChild);
			survivingWeights.push(rawWeight);
		}
	}

	if (survivingChildren.length === 0) {
		return null;
	}
	if (survivingChildren.length === 1) {
		return survivingChildren[0];
	}

	return {
		id: node.id || createLayoutUid('split'),
		type: 'split',
		direction: node.direction === 'col' ? 'col' : 'row',
		sizes: normalizeRatios(survivingWeights, survivingChildren.length),
		children: survivingChildren,
	};
}

export function normalizeInnerLayout(
	layout: PanelInnerLayout,
	blocksById: Readonly<Record<BlockId, BlockEntity>>,
	globallyClaimedBlocks: Set<BlockId>
): PanelInnerLayout {
	if (layout.mode === 'monolithic') {
		return { mode: 'monolithic' };
	}

	if (layout.mode === 'flow-board') {
		const normalizedRows: BlockRow[] = [];
		for (const row of layout.rows) {
			const survivingCols: BlockColumn[] = [];
			const survivingWeights: number[] = [];

			for (let cIdx = 0; cIdx < row.columns.length; cIdx++) {
				const col = row.columns[cIdx];
				const validBlockIds: BlockId[] = [];
				for (const blockId of col.blockIds) {
					if (blocksById[blockId] && !globallyClaimedBlocks.has(blockId)) {
						globallyClaimedBlocks.add(blockId);
						validBlockIds.push(blockId);
					}
				}
				const keepEmptyTrelloColumn =
					layout.variant === 'trello-columns' && row.columns.length > 1;
				if (validBlockIds.length === 0 && !keepEmptyTrelloColumn) {
					continue;
				}
				survivingCols.push({
					id: col.id || createLayoutUid('col'),
					title: col.title,
					minWidthPx: col.minWidthPx,
					blockIds: validBlockIds,
				});
				const w =
					typeof row.ratios[cIdx] === 'number' &&
					Number.isFinite(row.ratios[cIdx]) &&
					row.ratios[cIdx] > 0
						? row.ratios[cIdx]
						: 1;
				survivingWeights.push(w);
			}

			if (survivingCols.length > 0) {
				normalizedRows.push({
					id: row.id || createLayoutUid('row'),
					ratios: normalizeRatios(survivingWeights, survivingCols.length),
					columns: survivingCols,
				});
			}
		}

		return {
			mode: 'flow-board',
			variant: layout.variant === 'trello-columns' ? 'trello-columns' : 'notion-stack',
			gapPx:
				typeof layout.gapPx === 'number' && Number.isFinite(layout.gapPx)
					? Math.max(4, Math.min(24, Math.round(layout.gapPx)))
					: 8,
			rows: normalizedRows,
		};
	}

	const cols =
		typeof layout.columns === 'number' && Number.isFinite(layout.columns)
			? Math.max(2, Math.min(24, Math.round(layout.columns)))
			: 12;
	const validPlacements: GridBlockPlacement[] = [];
	for (const item of layout.placements) {
		if (!blocksById[item.blockId] || globallyClaimedBlocks.has(item.blockId)) {
			continue;
		}
		globallyClaimedBlocks.add(item.blockId);
		const colSpan = Math.max(1, Math.min(cols, Math.round(item.colSpan || 4)));
		const colStart = Math.max(1, Math.min(cols - colSpan + 1, Math.round(item.colStart || 1)));
		const rowSpan = Math.max(1, Math.min(24, Math.round(item.rowSpan || 2)));
		const rowStart = Math.max(1, Math.round(item.rowStart || 1));
		validPlacements.push({
			blockId: item.blockId,
			colStart,
			colSpan,
			rowStart,
			rowSpan,
		});
	}

	return {
		mode: 'bento-grid',
		columns: cols,
		rowUnitPx:
			typeof layout.rowUnitPx === 'number' && Number.isFinite(layout.rowUnitPx)
				? Math.max(24, Math.min(120, Math.round(layout.rowUnitPx)))
				: 36,
		gapPx:
			typeof layout.gapPx === 'number' && Number.isFinite(layout.gapPx)
				? Math.max(4, Math.min(24, Math.round(layout.gapPx)))
				: 8,
		placements: validPlacements,
	};
}

export function computeFlowBoardRowMinWidth(
	row: BlockRow,
	gapPx: number,
	blocksById: Readonly<Record<BlockId, BlockEntity>>
): number {
	if (row.columns.length === 0) return 0;
	let widthSum = 0;
	for (const col of row.columns) {
		let colMin = col.minWidthPx ?? 120;
		for (const blockId of col.blockIds) {
			const entity = blocksById[blockId];
			if (!entity) continue;
			const desc = GLOBAL_WIDGET_REGISTRY[entity.widgetType];
			if (desc && desc.minWidthPx > colMin) {
				colMin = desc.minWidthPx;
			}
		}
		widthSum += colMin;
	}
	return widthSum + (row.columns.length - 1) * gapPx + PANEL_BODY_PADDING_PX * 2;
}

export function computeFlowBoardWrapState(
	row: BlockRow,
	gapPx: number,
	blocksById: Readonly<Record<BlockId, BlockEntity>>,
	availablePanelWidthPx: number,
	previouslyStacked: boolean
): boolean {
	if (row.columns.length <= 1) return false;
	const requiredMultiColWidth = computeFlowBoardRowMinWidth(row, gapPx, blocksById);
	if (previouslyStacked) {
		return availablePanelWidthPx < requiredMultiColWidth + WRAP_HYSTERESIS_PX;
	}
	return availablePanelWidthPx < requiredMultiColWidth;
}

export function computePanelEffectiveMinSize(
	panelId: PanelInstanceId,
	workspace: LayoutWorkspaceV2
): MinSizeBox {
	const desc = resolvePanelDescriptor(panelId, workspace.customPanels);
	const baseW = desc ? desc.baseMinWidthPx : 240;
	const baseH = desc ? desc.baseMinHeightPx : 180;

	const inner = workspace.panelInnerLayouts[panelId];
	if (!inner || inner.mode === 'monolithic') {
		return { minWidthPx: baseW, minHeightPx: baseH };
	}

	if (inner.mode === 'flow-board') {
		let widestSingleBlock = 140;
		for (const row of inner.rows) {
			for (const col of row.columns) {
				for (const blockId of col.blockIds) {
					const block = workspace.blocksById[blockId];
					if (!block) continue;
					const wDesc = GLOBAL_WIDGET_REGISTRY[block.widgetType];
					if (wDesc && wDesc.minWidthPx > widestSingleBlock) {
						widestSingleBlock = wDesc.minWidthPx;
					}
				}
			}
		}
		const softWrappedMinW = widestSingleBlock + PANEL_BODY_PADDING_PX * 2;
		return {
			minWidthPx: Math.max(baseW, softWrappedMinW),
			minHeightPx: Math.max(baseH, PANEL_HEADER_HEIGHT_PX + 120),
		};
	}

	return {
		minWidthPx: Math.max(baseW, 260),
		minHeightPx: Math.max(baseH, PANEL_HEADER_HEIGHT_PX + inner.rowUnitPx * 3),
	};
}

export function computeNodeMinSize(
	node: LayoutNode,
	workspace: LayoutWorkspaceV2,
	activePanelsFilter: ReadonlySet<PanelInstanceId>,
	gutterPx: number = OUTER_GUTTER_PX
): MinSizeBox {
	if (node.type === 'leaf') {
		const visibleTabs = node.tabs.filter((id) => activePanelsFilter.has(id));
		if (visibleTabs.length === 0) {
			return { minWidthPx: 0, minHeightPx: 0 };
		}
		let maxW = 0;
		let maxH = 0;
		for (const tabId of visibleTabs) {
			const box = computePanelEffectiveMinSize(tabId, workspace);
			if (box.minWidthPx > maxW) maxW = box.minWidthPx;
			if (box.minHeightPx > maxH) maxH = box.minHeightPx;
		}
		return { minWidthPx: maxW, minHeightPx: maxH };
	}

	const activeChildBoxes: MinSizeBox[] = [];
	for (const child of node.children) {
		const childBox = computeNodeMinSize(child, workspace, activePanelsFilter, gutterPx);
		if (childBox.minWidthPx > 0 && childBox.minHeightPx > 0) {
			activeChildBoxes.push(childBox);
		}
	}

	if (activeChildBoxes.length === 0) {
		return { minWidthPx: 0, minHeightPx: 0 };
	}

	if (node.direction === 'row') {
		let sumW = 0;
		let maxH = 0;
		for (const b of activeChildBoxes) {
			sumW += b.minWidthPx;
			if (b.minHeightPx > maxH) maxH = b.minHeightPx;
		}
		sumW += (activeChildBoxes.length - 1) * gutterPx;
		return { minWidthPx: sumW, minHeightPx: maxH };
	}

	let maxW = 0;
	let sumH = 0;
	for (const b of activeChildBoxes) {
		if (b.minWidthPx > maxW) maxW = b.minWidthPx;
		sumH += b.minHeightPx;
	}
	sumH += (activeChildBoxes.length - 1) * gutterPx;
	return { minWidthPx: maxW, minHeightPx: sumH };
}

function allocateClampedIntegerTrack(
	totalAvailablePx: number,
	weights: readonly number[],
	minPixels: readonly number[]
): number[] {
	const count = weights.length;
	if (count === 0) return [];
	const safeTotal = Math.max(0, Math.round(totalAvailablePx));
	if (count === 1) return [safeTotal];

	const normalizedWeights = normalizeRatios(weights, count);
	const minSum = minPixels.reduce((acc, v) => acc + v, 0);
	const rawAllocations = new Array<number>(count).fill(0);

	if (minSum >= safeTotal) {
		if (minSum <= 0) {
			for (let i = 0; i < count; i++) {
				rawAllocations[i] = safeTotal * normalizedWeights[i];
			}
		} else {
			for (let i = 0; i < count; i++) {
				rawAllocations[i] = (safeTotal * minPixels[i]) / minSum;
			}
		}
	} else {
		const locked = new Array<boolean>(count).fill(false);
		let remainingPx = safeTotal;
		let remainingWeight = 1;

		for (let pass = 0; pass < count; pass++) {
			let clampedAny = false;
			for (let i = 0; i < count; i++) {
				if (locked[i]) continue;
				const shareWeight = remainingWeight > 0 ? normalizedWeights[i] / remainingWeight : 0;
				const proposed = remainingPx * shareWeight;
				if (proposed < minPixels[i]) {
					rawAllocations[i] = minPixels[i];
					locked[i] = true;
					remainingPx -= minPixels[i];
					remainingWeight -= normalizedWeights[i];
					clampedAny = true;
				}
			}
			if (!clampedAny) break;
		}

		for (let i = 0; i < count; i++) {
			if (!locked[i]) {
				const shareWeight = remainingWeight > 0 ? normalizedWeights[i] / remainingWeight : 0;
				rawAllocations[i] = Math.max(minPixels[i], remainingPx * shareWeight);
			}
		}
	}

	const intSizes = rawAllocations.map((val) => Math.max(0, Math.floor(val)));
	let residual = safeTotal - intSizes.reduce((acc, v) => acc + v, 0);

	const orderByFraction = rawAllocations
		.map((val, idx) => ({ idx, frac: val - Math.floor(val) }))
		.sort((a, b) => b.frac - a.frac);

	let cursor = 0;
	while (residual > 0 && orderByFraction.length > 0) {
		const targetIdx = orderByFraction[cursor % orderByFraction.length].idx;
		intSizes[targetIdx] += 1;
		residual -= 1;
		cursor += 1;
	}

	while (residual < 0) {
		let reduced = false;
		for (let i = count - 1; i >= 0 && residual < 0; i--) {
			if (intSizes[i] > 0) {
				intSizes[i] -= 1;
				residual += 1;
				reduced = true;
			}
		}
		if (!reduced) break;
	}

	return intSizes;
}

function collectAllKnownPanelIds(
	customPanels: Record<CustomPanelId, CustomPanelMeta>
): PanelInstanceId[] {
	const customIds = Object.keys(customPanels) as CustomPanelId[];
	return [...BUILTIN_PANEL_IDS, ...customIds];
}

export function projectSceneGeometry(
	workspace: LayoutWorkspaceV2,
	scene: SceneId,
	rawContainerWidth: number,
	rawContainerHeight: number,
	runtimeVisiblePanels: ReadonlySet<PanelInstanceId>,
	gutterPx: number = OUTER_GUTTER_PX,
	maximizedPanelId: PanelInstanceId | null = null
): SceneGeometryProjection {
	const containerWidth = Math.max(0, Math.round(rawContainerWidth));
	const containerHeight = Math.max(0, Math.round(rawContainerHeight));
	const safeGutter = Math.max(2, Math.min(20, Math.round(gutterPx)));
	const sceneState = workspace.scenes[scene];

	const activeScenePanels = new Set<PanelInstanceId>();
	for (const panelId of runtimeVisiblePanels) {
		const desc = resolvePanelDescriptor(panelId, workspace.customPanels);
		if (!desc || !desc.allowedScenes.includes(scene)) continue;
		if (sceneState.collapsedPanels[panelId]) continue;
		activeScenePanels.add(panelId);
	}

	const leaves: ProjectedLeafSlot[] = [];
	const sashes: ProjectedSashBar[] = [];

	const isZenMaximized = Boolean(maximizedPanelId && activeScenePanels.has(maximizedPanelId));
	const rootMin = computeNodeMinSize(sceneState.root, workspace, activeScenePanels, safeGutter);
	const isResponsiveFallback =
		!isZenMaximized &&
		containerWidth > 0 &&
		(containerWidth < RESPONSIVE_FALLBACK_BREAKPOINT_PX || containerWidth < rootMin.minWidthPx);

	if (isZenMaximized && maximizedPanelId) {
		let hostLeafId = 'zen-maximized';
		let hostLocked = false;
		const findLeaf = (node: LayoutNode): void => {
			if (node.type === 'leaf') {
				if (node.tabs.includes(maximizedPanelId)) {
					hostLeafId = node.id;
					hostLocked = Boolean(node.locked);
				}
				return;
			}
			for (const c of node.children) findLeaf(c);
		};
		findLeaf(sceneState.root);

		leaves.push({
			leafId: hostLeafId,
			tabs: [maximizedPanelId],
			activeTab: maximizedPanelId,
			locked: hostLocked,
			rect: { x: 0, y: 0, width: containerWidth, height: containerHeight },
		});
	} else if (isResponsiveFallback) {
		const collectedPanels: PanelInstanceId[] = [];
		const walkLeaves = (node: LayoutNode): void => {
			if (node.type === 'leaf') {
				for (const tab of node.tabs) {
					if (activeScenePanels.has(tab) && !collectedPanels.includes(tab)) {
						collectedPanels.push(tab);
					}
				}
				return;
			}
			for (const child of node.children) {
				walkLeaves(child);
			}
		};
		walkLeaves(sceneState.root);

		if (collectedPanels.length > 0) {
			const primaryMandatory = collectedPanels.find((id) => {
				const d = resolvePanelDescriptor(id, workspace.customPanels);
				return d ? d.mandatoryInScenes.includes(scene) && id !== 'chat' : false;
			});
			const hasChat = collectedPanels.includes('chat');

			if (primaryMandatory && hasChat && collectedPanels.length >= 2 && containerHeight >= 420) {
				const topTabs: PanelInstanceId[] = collectedPanels.filter((id) => id !== 'chat');
				const topHeight = Math.round((containerHeight - safeGutter) * 0.66);
				const bottomHeight = Math.max(0, containerHeight - safeGutter - topHeight);

				leaves.push({
					leafId: 'fallback-primary',
					tabs: topTabs,
					activeTab: topTabs.includes(primaryMandatory) ? primaryMandatory : topTabs[0],
					locked: true,
					rect: { x: 0, y: 0, width: containerWidth, height: topHeight },
				});
				leaves.push({
					leafId: 'fallback-chat',
					tabs: ['chat'],
					activeTab: 'chat',
					locked: true,
					rect: {
						x: 0,
						y: topHeight + safeGutter,
						width: containerWidth,
						height: bottomHeight,
					},
				});
			} else {
				leaves.push({
					leafId: 'fallback-single-stack',
					tabs: collectedPanels,
					activeTab: primaryMandatory ?? collectedPanels[0],
					locked: true,
					rect: { x: 0, y: 0, width: containerWidth, height: containerHeight },
				});
			}
		}
	} else {
		const projectNode = (node: LayoutNode, bounds: IntegerRect): void => {
			if (node.type === 'leaf') {
				const visibleTabs = node.tabs.filter((t) => activeScenePanels.has(t));
				if (visibleTabs.length === 0) return;
				const activeTab = visibleTabs.includes(node.activeTab)
					? node.activeTab
					: visibleTabs[0];
				leaves.push({
					leafId: node.id,
					tabs: visibleTabs,
					activeTab,
					locked: Boolean(node.locked),
					rect: bounds,
				});
				return;
			}

			const activeEntries: {
				child: LayoutNode;
				weight: number;
				minBox: MinSizeBox;
				originalIndex: number;
			}[] = [];

			for (let i = 0; i < node.children.length; i++) {
				const child = node.children[i];
				const minBox = computeNodeMinSize(child, workspace, activeScenePanels, safeGutter);
				if (minBox.minWidthPx <= 0 || minBox.minHeightPx <= 0) continue;
				activeEntries.push({
					child,
					weight: node.sizes[i] ?? 1 / node.children.length,
					minBox,
					originalIndex: i,
				});
			}

			if (activeEntries.length === 0) return;
			if (activeEntries.length === 1) {
				projectNode(activeEntries[0].child, bounds);
				return;
			}

			const totalGuttersPx = (activeEntries.length - 1) * safeGutter;
			if (node.direction === 'row') {
				const availW = Math.max(0, bounds.width - totalGuttersPx);
				const widths = allocateClampedIntegerTrack(
					availW,
					activeEntries.map((e) => e.weight),
					activeEntries.map((e) => e.minBox.minWidthPx)
				);
				let cursorX = bounds.x;
				for (let k = 0; k < activeEntries.length; k++) {
					const w = widths[k];
					projectNode(activeEntries[k].child, {
						x: cursorX,
						y: bounds.y,
						width: w,
						height: bounds.height,
					});
					cursorX += w;
					if (k < activeEntries.length - 1) {
						sashes.push({
							sashKey: `${node.id}:${activeEntries[k].originalIndex}`,
							splitNodeId: node.id,
							gutterIndex: activeEntries[k].originalIndex,
							direction: 'row',
							rect: {
								x: cursorX,
								y: bounds.y,
								width: safeGutter,
								height: bounds.height,
							},
						});
						cursorX += safeGutter;
					}
				}
			} else {
				const availH = Math.max(0, bounds.height - totalGuttersPx);
				const heights = allocateClampedIntegerTrack(
					availH,
					activeEntries.map((e) => e.weight),
					activeEntries.map((e) => e.minBox.minHeightPx)
				);
				let cursorY = bounds.y;
				for (let k = 0; k < activeEntries.length; k++) {
					const h = heights[k];
					projectNode(activeEntries[k].child, {
						x: bounds.x,
						y: cursorY,
						width: bounds.width,
						height: h,
					});
					cursorY += h;
					if (k < activeEntries.length - 1) {
						sashes.push({
							sashKey: `${node.id}:${activeEntries[k].originalIndex}`,
							splitNodeId: node.id,
							gutterIndex: activeEntries[k].originalIndex,
							direction: 'col',
							rect: {
								x: bounds.x,
								y: cursorY,
								width: bounds.width,
								height: safeGutter,
							},
						});
						cursorY += safeGutter;
					}
				}
			}
		};

		projectNode(sceneState.root, {
			x: 0,
			y: 0,
			width: containerWidth,
			height: containerHeight,
		});
	}

	const allPanelIds = collectAllKnownPanelIds(workspace.customPanels);
	const panelStyles = {} as Record<PanelInstanceId, ProjectedPanelMountStyle>;

	for (const panelId of allPanelIds) {
		panelStyles[panelId] = {
			panelId,
			isVisible: false,
			leafId: null,
			hasTabHeader: false,
			rect: { x: 0, y: 0, width: 0, height: 0 },
			cssStyle: {
				display: 'none',
				position: 'absolute',
				left: '0px',
				top: '0px',
				width: '0px',
				height: '0px',
				zIndex: '0',
			},
		};
	}

	for (const leaf of leaves) {
		const hasMultipleTabs = leaf.tabs.length > 1;
		for (const tabPanelId of leaf.tabs) {
			const isSelectedTab = tabPanelId === leaf.activeTab;
			const displayMode: 'grid' | 'block' | 'none' = !isSelectedTab
				? 'none'
				: tabPanelId === 'gameStage'
					? 'block'
					: 'grid';

			panelStyles[tabPanelId] = {
				panelId: tabPanelId,
				isVisible: isSelectedTab,
				leafId: leaf.leafId,
				hasTabHeader: hasMultipleTabs,
				rect: leaf.rect,
				cssStyle: {
					display: displayMode,
					position: 'absolute',
					left: `${leaf.rect.x}px`,
					top: `${leaf.rect.y}px`,
					width: `${leaf.rect.width}px`,
					height: `${leaf.rect.height}px`,
					zIndex: isSelectedTab ? '2' : '1',
				},
			};
		}
	}

	return {
		scene,
		isResponsiveFallback,
		containerWidth,
		containerHeight,
		leaves,
		sashes,
		panelStyles,
	};
}

export function areIntegerRectsEqual(a: IntegerRect, b: IntegerRect): boolean {
	return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function areSceneProjectionsEqual(
	prev: SceneGeometryProjection | null,
	next: SceneGeometryProjection
): boolean {
	if (!prev) return false;
	if (
		prev.scene !== next.scene ||
		prev.isResponsiveFallback !== next.isResponsiveFallback ||
		prev.containerWidth !== next.containerWidth ||
		prev.containerHeight !== next.containerHeight ||
		prev.leaves.length !== next.leaves.length ||
		prev.sashes.length !== next.sashes.length
	) {
		return false;
	}

	for (let i = 0; i < prev.leaves.length; i++) {
		const pl = prev.leaves[i];
		const nl = next.leaves[i];
		if (
			pl.leafId !== nl.leafId ||
			pl.activeTab !== nl.activeTab ||
			pl.locked !== nl.locked ||
			pl.tabs.length !== nl.tabs.length ||
			!areIntegerRectsEqual(pl.rect, nl.rect)
		) {
			return false;
		}
		for (let t = 0; t < pl.tabs.length; t++) {
			if (pl.tabs[t] !== nl.tabs[t]) return false;
		}
	}

	for (let i = 0; i < prev.sashes.length; i++) {
		const ps = prev.sashes[i];
		const ns = next.sashes[i];
		if (ps.sashKey !== ns.sashKey || !areIntegerRectsEqual(ps.rect, ns.rect)) {
			return false;
		}
	}

	return true;
}

export function resizeOuterSash(
	root: LayoutNode,
	splitNodeId: string,
	gutterIndex: number,
	deltaRatio: number,
	minRatioLeft: number,
	minRatioRight: number
): LayoutNode {
	if (root.type === 'leaf') return root;

	if (root.id === splitNodeId) {
		if (gutterIndex < 0 || gutterIndex >= root.children.length - 1) {
			return root;
		}
		const nextSizes = [...root.sizes];
		const pairSum = nextSizes[gutterIndex] + nextSizes[gutterIndex + 1];
		const safeMinLeft = Math.max(0.01, Math.min(pairSum - 0.01, minRatioLeft));
		const safeMinRight = Math.max(0.01, Math.min(pairSum - safeMinLeft, minRatioRight));
		const clampedLeft = Math.min(
			pairSum - safeMinRight,
			Math.max(safeMinLeft, nextSizes[gutterIndex] + deltaRatio)
		);
		const clampedRight = Math.max(0.01, pairSum - clampedLeft);
		nextSizes[gutterIndex] = clampedLeft;
		nextSizes[gutterIndex + 1] = clampedRight;
		return {
			...root,
			sizes: normalizeRatios(nextSizes, nextSizes.length),
		};
	}

	return {
		...root,
		children: root.children.map((child) =>
			resizeOuterSash(child, splitNodeId, gutterIndex, deltaRatio, minRatioLeft, minRatioRight)
		),
	};
}

export function resizeInnerColumnGutter(
	layout: FlowBoardInnerLayout,
	rowId: string,
	gutterIndex: number,
	deltaRatio: number,
	minRatioLeft: number,
	minRatioRight: number
): FlowBoardInnerLayout {
	let mutated = false;
	const nextRows = layout.rows.map((row) => {
		if (row.id !== rowId) return row;
		if (gutterIndex < 0 || gutterIndex >= row.columns.length - 1) return row;
		const nextRatios = [...row.ratios];
		const pairSum = nextRatios[gutterIndex] + nextRatios[gutterIndex + 1];
		const safeMinLeft = Math.max(0.05, Math.min(pairSum - 0.05, minRatioLeft));
		const safeMinRight = Math.max(0.05, Math.min(pairSum - safeMinLeft, minRatioRight));
		const clampedLeft = Math.min(
			pairSum - safeMinRight,
			Math.max(safeMinLeft, nextRatios[gutterIndex] + deltaRatio)
		);
		const clampedRight = Math.max(0.05, pairSum - clampedLeft);
		nextRatios[gutterIndex] = clampedLeft;
		nextRatios[gutterIndex + 1] = clampedRight;
		mutated = true;
		return {
			...row,
			ratios: normalizeRatios(nextRatios, nextRatios.length),
		};
	});

	if (!mutated) return layout;
	return {
		...layout,
		rows: nextRows,
	};
}

export function dockOrSwapPanelInScene(
	workspace: LayoutWorkspaceV2,
	scene: SceneId,
	movingPanelId: PanelInstanceId,
	targetLeafId: string,
	zone: DropZone5,
	allowTabStacking: boolean
): LayoutWorkspaceV2 {
	const sceneState = workspace.scenes[scene];
	const validPanels = new Set<PanelInstanceId>();
	for (const id of collectAllKnownPanelIds(workspace.customPanels)) {
		const desc = resolvePanelDescriptor(id, workspace.customPanels);
		if (desc && desc.allowedScenes.includes(scene)) {
			validPanels.add(id);
		}
	}

	if (!validPanels.has(movingPanelId)) return workspace;

	let sourceLeafId: string | null = null;
	const findSource = (n: LayoutNode): void => {
		if (n.type === 'leaf') {
			if (n.tabs.includes(movingPanelId)) sourceLeafId = n.id;
			return;
		}
		for (const c of n.children) findSource(c);
	};
	findSource(sceneState.root);

	if (sourceLeafId === targetLeafId && zone === 'center') {
		return workspace;
	}

	if (zone === 'center' && !allowTabStacking && sourceLeafId) {
		let targetPrimaryPanel: PanelInstanceId | null = null;
		const findTargetTab = (n: LayoutNode): void => {
			if (n.type === 'leaf' && n.id === targetLeafId) {
				if (!n.locked) targetPrimaryPanel = n.activeTab;
				return;
			}
			if (n.type === 'split') n.children.forEach(findTargetTab);
		};
		findTargetTab(sceneState.root);
		if (!targetPrimaryPanel) return workspace;

		const swappedPanel = targetPrimaryPanel;
		const swapNodes = (n: LayoutNode): LayoutNode => {
			if (n.type === 'leaf') {
				if (n.id === sourceLeafId) {
					const tabs = n.tabs.map((t) => (t === movingPanelId ? swappedPanel : t));
					return {
						...n,
						tabs,
						activeTab: n.activeTab === movingPanelId ? swappedPanel : n.activeTab,
					};
				}
				if (n.id === targetLeafId) {
					const tabs = n.tabs.map((t) => (t === swappedPanel ? movingPanelId : t));
					return {
						...n,
						tabs,
						activeTab: movingPanelId,
					};
				}
				return n;
			}
			return { ...n, children: n.children.map(swapNodes) };
		};

		const nextRoot = normalizeOuterTree(swapNodes(sceneState.root), validPanels);
		if (!nextRoot) return workspace;
		return {
			...workspace,
			scenes: {
				...workspace.scenes,
				[scene]: { ...sceneState, root: nextRoot },
			},
		};
	}

	const stripMovingPanel = (n: LayoutNode): LayoutNode => {
		if (n.type === 'leaf') {
			if (n.id === targetLeafId && n.tabs.length === 1 && n.tabs[0] === movingPanelId) {
				return n;
			}
			const remaining = n.tabs.filter((t) => t !== movingPanelId);
			return {
				...n,
				tabs: remaining,
				activeTab: remaining.includes(n.activeTab)
					? n.activeTab
					: (remaining[0] ?? n.activeTab),
			};
		}
		return { ...n, children: n.children.map(stripMovingPanel) };
	};

	const strippedTree = stripMovingPanel(sceneState.root);

	const insertIntoTarget = (n: LayoutNode): LayoutNode => {
		if (n.type === 'leaf') {
			if (n.id !== targetLeafId || n.locked) return n;

			if (zone === 'center') {
				const nextTabs = n.tabs.includes(movingPanelId)
					? n.tabs
					: [...n.tabs, movingPanelId];
				return {
					...n,
					tabs: nextTabs,
					activeTab: movingPanelId,
				};
			}

			const direction: SplitDirection = zone === 'left' || zone === 'right' ? 'row' : 'col';
			const insertFirst = zone === 'left' || zone === 'top';
			const createdLeaf: LeafNode = {
				id: createLayoutUid('leaf'),
				type: 'leaf',
				tabs: [movingPanelId],
				activeTab: movingPanelId,
				locked: false,
			};
			const existingCleaned: LeafNode = {
				...n,
				tabs: n.tabs.filter((t) => t !== movingPanelId),
			};
			if (existingCleaned.tabs.length === 0) {
				return createdLeaf;
			}
			existingCleaned.activeTab = existingCleaned.tabs.includes(existingCleaned.activeTab)
				? existingCleaned.activeTab
				: existingCleaned.tabs[0];

			const splitWrapper: SplitNode = {
				id: createLayoutUid('split'),
				type: 'split',
				direction,
				sizes: [0.5, 0.5],
				children: insertFirst
					? [createdLeaf, existingCleaned]
					: [existingCleaned, createdLeaf],
			};
			return splitWrapper;
		}

		return { ...n, children: n.children.map(insertIntoTarget) };
	};

	const mutatedRoot = normalizeOuterTree(insertIntoTarget(strippedTree), validPanels);
	if (!mutatedRoot) return workspace;

	const nextCollapsed = { ...sceneState.collapsedPanels };
	delete nextCollapsed[movingPanelId];

	return {
		...workspace,
		scenes: {
			...workspace.scenes,
			[scene]: {
				root: mutatedRoot,
				collapsedPanels: nextCollapsed,
			},
		},
	};
}

export function moveBlockInWorkspace(
	workspace: LayoutWorkspaceV2,
	blockId: BlockId,
	sourcePanelId: PanelInstanceId,
	dropTarget: BlockDropTarget,
	boundaryMode: BlockDragBoundaryMode = DEFAULT_BLOCK_BOUNDARY_MODE
): LayoutWorkspaceV2 {
	const blockEntity = workspace.blocksById[blockId];
	if (!blockEntity) return workspace;

	const { targetPanelId } = dropTarget;
	if (boundaryMode === 'confined-to-panel' && sourcePanelId !== targetPanelId) {
		return workspace;
	}

	const targetPanelDesc = resolvePanelDescriptor(targetPanelId, workspace.customPanels);
	const widgetDesc = GLOBAL_WIDGET_REGISTRY[blockEntity.widgetType];
	if (!targetPanelDesc || !widgetDesc) return workspace;
	if (targetPanelDesc.kind === 'monolithic') return workspace;
	if (!widgetDesc.compatibleHostKinds.includes(targetPanelDesc.kind)) {
		return workspace;
	}

	const sourceLayout = workspace.panelInnerLayouts[sourcePanelId];
	const targetLayout = workspace.panelInnerLayouts[targetPanelId];
	if (
		!sourceLayout ||
		sourceLayout.mode !== 'flow-board' ||
		!targetLayout ||
		targetLayout.mode !== 'flow-board'
	) {
		return workspace;
	}

	const cloneBoardWithoutBlock = (board: FlowBoardInnerLayout): FlowBoardInnerLayout => ({
		...board,
		rows: board.rows.map((r) => ({
			...r,
			ratios: [...r.ratios],
			columns: r.columns.map((c) => ({
				...c,
				blockIds: c.blockIds.filter((id) => id !== blockId),
			})),
		})),
	});

	const strippedSource = cloneBoardWithoutBlock(sourceLayout);
	const workingTarget =
		sourcePanelId === targetPanelId ? strippedSource : cloneBoardWithoutBlock(targetLayout);

	if (dropTarget.kind === 'reorder-in-col') {
		for (const row of workingTarget.rows) {
			if (row.id !== dropTarget.rowId) continue;
			for (const col of row.columns) {
				if (col.id !== dropTarget.colId) continue;
				const clampedIdx = Math.max(0, Math.min(col.blockIds.length, dropTarget.insertIndex));
				col.blockIds.splice(clampedIdx, 0, blockId);
			}
		}
	} else if (dropTarget.kind === 'split-row-col') {
		for (const row of workingTarget.rows) {
			if (row.id !== dropTarget.rowId) continue;
			const refIdx = row.columns.findIndex((c) => c.id === dropTarget.referenceColId);
			if (refIdx === -1) continue;
			const newCol: BlockColumn = {
				id: createLayoutUid('col'),
				blockIds: [blockId],
			};
			const refRatio = row.ratios[refIdx] ?? 1 / row.columns.length;
			const halfRatio = refRatio / 2;
			row.ratios[refIdx] = halfRatio;
			const insertPos = dropTarget.side === 'left' ? refIdx : refIdx + 1;
			row.columns.splice(insertPos, 0, newCol);
			row.ratios.splice(insertPos, 0, halfRatio);
			row.ratios = normalizeRatios(row.ratios, row.columns.length);
		}
	} else if (dropTarget.kind === 'insert-new-row') {
		const newRow: BlockRow = {
			id: createLayoutUid('row'),
			ratios: [1],
			columns: [
				{
					id: createLayoutUid('col'),
					blockIds: [blockId],
				},
			],
		};
		const clampedRowIdx = Math.max(
			0,
			Math.min(workingTarget.rows.length, dropTarget.insertRowIndex)
		);
		workingTarget.rows.splice(clampedRowIdx, 0, newRow);
	}

	const nextPanelLayouts: Partial<Record<PanelInstanceId, PanelInnerLayout>> = {
		...workspace.panelInnerLayouts,
	};

	const claimed = new Set<BlockId>();
	for (const [pId, pLayout] of Object.entries(nextPanelLayouts) as [
		PanelInstanceId,
		PanelInnerLayout | undefined,
	][]) {
		if (!pLayout || pId === sourcePanelId || pId === targetPanelId) continue;
		normalizeInnerLayout(pLayout, workspace.blocksById, claimed);
	}

	nextPanelLayouts[targetPanelId] = normalizeInnerLayout(
		workingTarget,
		workspace.blocksById,
		claimed
	);
	if (sourcePanelId !== targetPanelId) {
		nextPanelLayouts[sourcePanelId] = normalizeInnerLayout(
			strippedSource,
			workspace.blocksById,
			claimed
		);
	}

	return {
		...workspace,
		panelInnerLayouts: nextPanelLayouts,
	};
}

export function equalizeAllSplits(node: LayoutNode): LayoutNode {
	if (node.type === 'leaf') return node;
	const equalWeights = new Array<number>(node.children.length).fill(1);
	return {
		...node,
		sizes: normalizeRatios(equalWeights, node.children.length),
		children: node.children.map(equalizeAllSplits),
	};
}

export function toggleLeafLockedInTree(
	node: LayoutNode,
	leafId: string,
	forceLocked?: boolean
): LayoutNode {
	if (node.type === 'leaf') {
		if (node.id !== leafId) return node;
		const nextLocked = typeof forceLocked === 'boolean' ? forceLocked : !node.locked;
		return { ...node, locked: nextLocked };
	}
	return {
		...node,
		children: node.children.map((c) => toggleLeafLockedInTree(c, leafId, forceLocked)),
	};
}

export function setAllLeavesLockedInTree(node: LayoutNode, locked: boolean): LayoutNode {
	if (node.type === 'leaf') {
		return { ...node, locked };
	}
	return {
		...node,
		children: node.children.map((c) => setAllLeavesLockedInTree(c, locked)),
	};
}
