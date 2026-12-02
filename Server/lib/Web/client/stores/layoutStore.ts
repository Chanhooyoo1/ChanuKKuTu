import { defineStore } from 'pinia';
import { computed, ref, shallowRef, watch } from 'vue';
import { useDialogStore } from './dialogStore';
import type {
	ActivePointerSession,
	BentoGridInnerLayout,
	BlockDragBoundaryMode,
	BlockDropTarget,
	BlockEntity,
	BlockId,
	CustomPanelId,
	CustomPanelMeta,
	DropZone5,
	FlowBoardInnerLayout,
	GridBlockPlacement,
	GutterPreset,
	JsonObject,
	LayoutNode,
	LayoutWorkspaceV2,
	PanelInnerLayout,
	PanelInstanceId,
	SceneGeometryProjection,
	SceneId,
	SplitDirection,
	WidgetTypeId,
} from '../layout/layoutTypes';
import {
	BUILTIN_PANEL_IDS,
	GLOBAL_WIDGET_REGISTRY,
	ME_REQUIRED_WIDGET_TYPES,
	resolvePanelDescriptor,
} from '../layout/registries';
import {
	areSceneProjectionsEqual,
	computeNodeMinSize,
	createLayoutUid,
	DEFAULT_BLOCK_BOUNDARY_MODE,
	dockOrSwapPanelInScene,
	equalizeAllSplits,
	moveBlockInWorkspace,
	normalizeInnerLayout,
	normalizeOuterTree,
	normalizeRatios,
	projectSceneGeometry,
	resizeInnerColumnGutter,
	resizeOuterSash,
	setAllLeavesLockedInTree,
	toggleLeafLockedInTree,
} from '../layout/layoutEngine';
import {
	createDefaultSceneTree,
	createDefaultWorkspaceV2,
	hydrateLayoutWorkspace,
	LAYOUT_STORAGE_KEY,
	serializeWorkspaceEnvelope,
} from '../layout/storageMigration';
import type { LayoutPointerCoordinator } from '../layout/pointerCoordinator';

export const LAYOUT_PRESETS_STORAGE_KEY = 'kkutu_custom_layout_presets';
const PERSIST_DEBOUNCE_MS = 250;
const MAX_UNDO_HISTORY = 20;

export const GUTTER_PRESET_PX: Record<GutterPreset, number> = {
	compact: 4,
	normal: 6,
	wide: 12,
};

export interface SavedLayoutPreset {
	id: string;
	name: string;
	savedAt: number;
	serializedWorkspace: string;
}

function safeLocalStorageGet(key: string): string | null {
	try {
		return window.localStorage.getItem(key);
	} catch {
		return null;
	}
}

function safeLocalStorageSet(key: string, value: string): void {
	try {
		window.localStorage.setItem(key, value);
	} catch {
		// QuotaExceededError or private browsing storage block
	}
}

function loadInitialPresets(): Record<string, SavedLayoutPreset> {
	const raw = safeLocalStorageGet(LAYOUT_PRESETS_STORAGE_KEY);
	if (!raw) return {};
	try {
		const parsed: unknown = JSON.parse(raw);
		if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
			return {};
		}
		const result: Record<string, SavedLayoutPreset> = {};
		for (const [id, entry] of Object.entries(parsed as Record<string, unknown>)) {
			if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
			const rec = entry as Record<string, unknown>;
			if (
				typeof rec.name === 'string' &&
				typeof rec.serializedWorkspace === 'string' &&
				rec.name.trim().length > 0
			) {
				result[id] = {
					id,
					name: rec.name.slice(0, 40),
					savedAt:
						typeof rec.savedAt === 'number' && Number.isFinite(rec.savedAt)
							? rec.savedAt
							: Date.now(),
					serializedWorkspace: rec.serializedWorkspace,
				};
			}
		}
		return result;
	} catch {
		return {};
	}
}

function replaceSplitSizes(
	node: LayoutNode,
	splitNodeId: string,
	sizes: readonly number[]
): LayoutNode {
	if (node.type === 'leaf') return node;
	if (node.id === splitNodeId) {
		return {
			...node,
			sizes: normalizeRatios(sizes, node.children.length),
		};
	}
	return {
		...node,
		children: node.children.map((child) => replaceSplitSizes(child, splitNodeId, sizes)),
	};
}

function replaceFlowRowRatios(
	board: FlowBoardInnerLayout,
	rowId: string,
	ratios: readonly number[]
): FlowBoardInnerLayout {
	return {
		...board,
		rows: board.rows.map((row) =>
			row.id === rowId
				? {
						...row,
						ratios: normalizeRatios(ratios, row.columns.length),
					}
				: row
		),
	};
}

export const useLayoutStore = defineStore('layout', () => {
	const dialogStore = useDialogStore();

	const workspace = shallowRef<LayoutWorkspaceV2>(
		hydrateLayoutWorkspace(safeLocalStorageGet(LAYOUT_STORAGE_KEY))
	);
	const editMode = ref<boolean>(false);
	const allowTabStacking = ref<boolean>(true);
	const blockBoundaryMode = ref<BlockDragBoundaryMode>(DEFAULT_BLOCK_BOUNDARY_MODE);
	const containerWidth = ref<number>(0);
	const containerHeight = ref<number>(0);
	const sceneOverride = ref<SceneId | null>(null);
	const activeSession = shallowRef<ActivePointerSession>({ status: 'idle' });
	const customPresets = shallowRef<Record<string, SavedLayoutPreset>>(loadInitialPresets());
	const undoCount = ref<number>(0);
	const redoCount = ref<number>(0);
	const showGridGuide = ref<boolean>(false);
	const gutterPreset = ref<GutterPreset>('normal');
	const maximizedPanelId = ref<PanelInstanceId | null>(null);

	const undoStack: LayoutWorkspaceV2[] = [];
	const redoStack: LayoutWorkspaceV2[] = [];
	const attachedCoordinators = new Set<LayoutPointerCoordinator>();
	let persistTimerId: number | null = null;
	let resizeBaseWorkspace: LayoutWorkspaceV2 | null = null;

	const gutterPx = computed<number>(() => GUTTER_PRESET_PX[gutterPreset.value]);

	const currentScene = computed<SceneId>(() => {
		if (sceneOverride.value) return sceneOverride.value;
		void dialogStore.dataVersion;
		const leg = dialogStore.getLegacy();
		const $data = leg.$data || {};
		if ($data._replay || $data.practicing) return 'game';
		if ($data.place && ($data.room?.gaming || $data.resulting)) return 'game';
		if ($data.place && $data.room) return 'room';
		return 'lobby';
	});

	const isShopOpen = computed<boolean>(() => {
		void dialogStore.dataVersion;
		const leg = dialogStore.getLegacy();
		const $data = leg.$data || {};
		if ($data._replay || $data.practicing || $data.place) return false;
		return Boolean(dialogStore.shopVisible || $data._shop);
	});

	const runtimeVisiblePanels = computed<ReadonlySet<PanelInstanceId>>(() => {
		const scene = currentScene.value;
		const set = new Set<PanelInstanceId>();

		if (scene === 'lobby') {
			set.add('userList');
			set.add('roomList');
			set.add('me');
			set.add('chat');
			if (isShopOpen.value) {
				set.add('shop');
			}
		} else if (scene === 'room') {
			set.add('roomWaiting');
			set.add('me');
			set.add('chat');
			set.add('userList');
		} else {
			set.add('gameStage');
			set.add('chat');
		}

		for (const [customId, meta] of Object.entries(workspace.value.customPanels) as [
			CustomPanelId,
			CustomPanelMeta,
		][]) {
			if (meta.allowedScenes.includes(scene)) {
				set.add(customId);
			}
		}

		return set;
	});

	const projection = shallowRef<SceneGeometryProjection>(
		projectSceneGeometry(
			workspace.value,
			currentScene.value,
			containerWidth.value,
			containerHeight.value,
			runtimeVisiblePanels.value,
			gutterPx.value,
			maximizedPanelId.value
		)
	);

	function recomputeProjection(): void {
		const next = projectSceneGeometry(
			workspace.value,
			currentScene.value,
			containerWidth.value,
			containerHeight.value,
			runtimeVisiblePanels.value,
			gutterPx.value,
			maximizedPanelId.value
		);
		if (!areSceneProjectionsEqual(projection.value, next)) {
			projection.value = next;
		}
	}

	function pushUndoSnapshot(snapshot: LayoutWorkspaceV2): void {
		undoStack.push(snapshot);
		if (undoStack.length > MAX_UNDO_HISTORY) {
			undoStack.shift();
		}
		undoCount.value = undoStack.length;
		redoStack.length = 0;
		redoCount.value = 0;
	}

	function flushPersist(): void {
		if (persistTimerId !== null) {
			window.clearTimeout(persistTimerId);
			persistTimerId = null;
		}
		safeLocalStorageSet(LAYOUT_STORAGE_KEY, serializeWorkspaceEnvelope(workspace.value));
	}

	function schedulePersist(): void {
		if (persistTimerId !== null) {
			window.clearTimeout(persistTimerId);
		}
		persistTimerId = window.setTimeout(() => {
			persistTimerId = null;
			safeLocalStorageSet(LAYOUT_STORAGE_KEY, serializeWorkspaceEnvelope(workspace.value));
		}, PERSIST_DEBOUNCE_MS);
	}

	function persistPresets(): void {
		safeLocalStorageSet(LAYOUT_PRESETS_STORAGE_KEY, JSON.stringify(customPresets.value));
	}

	function commitWorkspaceMutation(
		next: LayoutWorkspaceV2,
		options: { recordUndo: boolean; immediatePersist: boolean }
	): void {
		if (next === workspace.value) return;
		if (options.recordUndo) {
			pushUndoSnapshot(workspace.value);
		}
		workspace.value = next;
		recomputeProjection();
		if (options.immediatePersist) {
			flushPersist();
		} else {
			schedulePersist();
		}
	}

	function setContainerSize(width: number, height: number): void {
		const nextW = Math.max(0, Math.round(width));
		const nextH = Math.max(0, Math.round(height));
		if (nextW === containerWidth.value && nextH === containerHeight.value) {
			return;
		}
		containerWidth.value = nextW;
		containerHeight.value = nextH;
		recomputeProjection();
	}

	function setSceneOverride(scene: SceneId | null): void {
		sceneOverride.value = scene;
	}

	function toggleEditMode(force?: boolean): void {
		const nextVal = typeof force === 'boolean' ? force : !editMode.value;
		editMode.value = nextVal;
		if (!nextVal) {
			for (const coord of attachedCoordinators) {
				coord.abortSession('edit-mode-locked');
			}
		}
	}

	function setBlockBoundaryMode(mode: BlockDragBoundaryMode): void {
		blockBoundaryMode.value = mode;
	}

	function setActiveSession(session: ActivePointerSession): void {
		activeSession.value = session;
	}

	function setActiveTab(leafId: string, panelId: PanelInstanceId): void {
		const scene = currentScene.value;
		const sceneState = workspace.value.scenes[scene];
		let changed = false;

		const updateLeaf = (node: LayoutNode): LayoutNode => {
			if (node.type === 'leaf') {
				if (node.id === leafId && node.tabs.includes(panelId) && node.activeTab !== panelId) {
					changed = true;
					return { ...node, activeTab: panelId };
				}
				return node;
			}
			return { ...node, children: node.children.map(updateLeaf) };
		};

		const nextRoot = updateLeaf(sceneState.root);
		if (!changed) return;

		commitWorkspaceMutation(
			{
				...workspace.value,
				scenes: {
					...workspace.value.scenes,
					[scene]: { ...sceneState, root: nextRoot },
				},
			},
			{ recordUndo: false, immediatePersist: false }
		);
	}

	function syncShopTabFocus(shopOpen: boolean): void {
		const lobbyState = workspace.value.scenes.lobby;
		let changed = false;

		const patchLeaf = (node: LayoutNode): LayoutNode => {
			if (node.type === 'leaf') {
				if (shopOpen && node.tabs.includes('shop') && node.activeTab !== 'shop') {
					changed = true;
					return { ...node, activeTab: 'shop' };
				}
				if (
					!shopOpen &&
					node.activeTab === 'shop' &&
					node.tabs.includes('roomList')
				) {
					changed = true;
					return { ...node, activeTab: 'roomList' };
				}
				return node;
			}
			return { ...node, children: node.children.map(patchLeaf) };
		};

		const nextRoot = patchLeaf(lobbyState.root);
		if (!changed) return;

		workspace.value = {
			...workspace.value,
			scenes: {
				...workspace.value.scenes,
				lobby: { ...lobbyState, root: nextRoot },
			},
		};
		recomputeProjection();
	}

	function canDockPanelAt(
		panelId: PanelInstanceId,
		targetLeafId: string,
		zone: DropZone5
	): boolean {
		const targetSlot = projection.value.leaves.find((l) => l.leafId === targetLeafId);
		if (!targetSlot || targetSlot.locked) return false;
		if (zone === 'center') {
			return !(targetSlot.tabs.length === 1 && targetSlot.tabs[0] === panelId);
		}

		const movingMin = computeNodeMinSize(
			{ id: 'tmp', type: 'leaf', tabs: [panelId], activeTab: panelId },
			workspace.value,
			new Set<PanelInstanceId>([panelId])
		);
		const targetMin = computeNodeMinSize(
			{
				id: targetSlot.leafId,
				type: 'leaf',
				tabs: targetSlot.tabs,
				activeTab: targetSlot.activeTab,
			},
			workspace.value,
			new Set<PanelInstanceId>(targetSlot.tabs)
		);

		if (zone === 'left' || zone === 'right') {
			return (
				targetSlot.rect.width >=
				movingMin.minWidthPx + targetMin.minWidthPx + gutterPx.value
			);
		}
		return (
			targetSlot.rect.height >=
			movingMin.minHeightPx + targetMin.minHeightPx + gutterPx.value
		);
	}

	function dockOrSwapPanel(
		movingPanelId: PanelInstanceId,
		targetLeafId: string,
		zone: DropZone5
	): void {
		const next = dockOrSwapPanelInScene(
			workspace.value,
			currentScene.value,
			movingPanelId,
			targetLeafId,
			zone,
			allowTabStacking.value
		);
		commitWorkspaceMutation(next, { recordUndo: true, immediatePersist: true });
	}

	function applyLiveOuterSashResize(
		splitNodeId: string,
		gutterIndex: number,
		initialSizes: readonly number[],
		deltaRatio: number,
		minRatioLeft: number,
		minRatioRight: number
	): void {
		if (!resizeBaseWorkspace) {
			resizeBaseWorkspace = workspace.value;
		}
		const scene = currentScene.value;
		const baseSceneState = resizeBaseWorkspace.scenes[scene];
		const baseWithInitial = replaceSplitSizes(baseSceneState.root, splitNodeId, initialSizes);
		const resizedRoot = resizeOuterSash(
			baseWithInitial,
			splitNodeId,
			gutterIndex,
			deltaRatio,
			minRatioLeft,
			minRatioRight
		);

		workspace.value = {
			...workspace.value,
			scenes: {
				...workspace.value.scenes,
				[scene]: { ...baseSceneState, root: resizedRoot },
			},
		};
		recomputeProjection();
	}

	function applyLiveInnerGutterResize(
		panelId: PanelInstanceId,
		rowId: string,
		gutterIndex: number,
		initialRatios: readonly number[],
		deltaRatio: number,
		minRatioLeft: number,
		minRatioRight: number
	): void {
		if (!resizeBaseWorkspace) {
			resizeBaseWorkspace = workspace.value;
		}
		const baseInner = resizeBaseWorkspace.panelInnerLayouts[panelId];
		if (!baseInner || baseInner.mode !== 'flow-board') return;

		const resetBoard = replaceFlowRowRatios(baseInner, rowId, initialRatios);
		const resizedBoard = resizeInnerColumnGutter(
			resetBoard,
			rowId,
			gutterIndex,
			deltaRatio,
			minRatioLeft,
			minRatioRight
		);

		workspace.value = {
			...workspace.value,
			panelInnerLayouts: {
				...workspace.value.panelInnerLayouts,
				[panelId]: resizedBoard,
			},
		};
		recomputeProjection();
	}

	function rollbackLiveResize(_session: ActivePointerSession): void {
		if (!resizeBaseWorkspace) return;
		workspace.value = resizeBaseWorkspace;
		resizeBaseWorkspace = null;
		recomputeProjection();
	}

	function commitResizeEnd(): void {
		if (resizeBaseWorkspace && resizeBaseWorkspace !== workspace.value) {
			pushUndoSnapshot(resizeBaseWorkspace);
		}
		resizeBaseWorkspace = null;
		flushPersist();
	}

	function togglePanelCollapsed(panelId: PanelInstanceId, forceCollapsed?: boolean): void {
		const scene = currentScene.value;
		const desc = resolvePanelDescriptor(panelId, workspace.value.customPanels);
		if (!desc || desc.mandatoryInScenes.includes(scene)) return;

		const sceneState = workspace.value.scenes[scene];
		const currentlyCollapsed = Boolean(sceneState.collapsedPanels[panelId]);
		const shouldCollapse =
			typeof forceCollapsed === 'boolean' ? forceCollapsed : !currentlyCollapsed;

		if (shouldCollapse === currentlyCollapsed) return;

		const nextCollapsed = { ...sceneState.collapsedPanels };
		if (shouldCollapse) {
			const slot = projection.value.leaves.find((l) => l.tabs.includes(panelId));
			nextCollapsed[panelId] = {
				previousLeafId: slot ? slot.leafId : '',
				previousRatio: 0.3,
			};
		} else {
			delete nextCollapsed[panelId];
		}

		commitWorkspaceMutation(
			{
				...workspace.value,
				scenes: {
					...workspace.value.scenes,
					[scene]: {
						...sceneState,
						collapsedPanels: nextCollapsed,
					},
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function moveBlock(
		blockId: BlockId,
		sourcePanelId: PanelInstanceId,
		dropTarget: BlockDropTarget
	): void {
		const next = moveBlockInWorkspace(
			workspace.value,
			blockId,
			sourcePanelId,
			dropTarget,
			blockBoundaryMode.value
		);
		commitWorkspaceMutation(next, { recordUndo: true, immediatePersist: true });
	}

	function addWidgetBlock(panelId: PanelInstanceId, widgetType: WidgetTypeId): BlockId | null {
		const panelDesc = resolvePanelDescriptor(panelId, workspace.value.customPanels);
		const widgetDesc = GLOBAL_WIDGET_REGISTRY[widgetType];
		if (!panelDesc || !widgetDesc || panelDesc.kind === 'monolithic') return null;
		if (!widgetDesc.compatibleHostKinds.includes(panelDesc.kind)) return null;

		if (widgetDesc.singletonScope === 'workspace') {
			const existsInWorkspace = Object.values(workspace.value.blocksById).some(
				(b) => b.widgetType === widgetType
			);
			if (existsInWorkspace) return null;
		}

		const inner = workspace.value.panelInnerLayouts[panelId];
		if (!inner || inner.mode === 'monolithic') return null;

		if (widgetDesc.singletonScope === 'per-panel') {
			const existsInPanel =
				inner.mode === 'flow-board'
					? inner.rows.some((r) =>
							r.columns.some((c) =>
								c.blockIds.some(
									(id) => workspace.value.blocksById[id]?.widgetType === widgetType
								)
							)
						)
					: inner.placements.some(
							(p) => workspace.value.blocksById[p.blockId]?.widgetType === widgetType
						);
			if (existsInPanel) return null;
		}

		const newBlockId = createLayoutUid('blk') as BlockId;
		const newEntity: BlockEntity = {
			id: newBlockId,
			widgetType,
			collapsed: false,
			heightMode: 'auto',
			state: widgetDesc.createDefaultState(),
		};

		let nextInner: PanelInnerLayout;
		if (inner.mode === 'flow-board') {
			nextInner = {
				...inner,
				rows: [
					...inner.rows,
					{
						id: createLayoutUid('row'),
						ratios: [1],
						columns: [{ id: createLayoutUid('col'), blockIds: [newBlockId] }],
					},
				],
			};
		} else {
			const nextRowStart = inner.placements.reduce(
				(acc, p) => Math.max(acc, p.rowStart + p.rowSpan),
				1
			);
			nextInner = {
				...inner,
				placements: [
					...inner.placements,
					{
						blockId: newBlockId,
						colStart: 1,
						colSpan: Math.min(inner.columns, widgetDesc.defaultColSpan),
						rowStart: nextRowStart,
						rowSpan: widgetDesc.defaultRowSpan,
					},
				],
			};
		}

		commitWorkspaceMutation(
			{
				...workspace.value,
				blocksById: {
					...workspace.value.blocksById,
					[newBlockId]: newEntity,
				},
				panelInnerLayouts: {
					...workspace.value.panelInnerLayouts,
					[panelId]: nextInner,
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
		return newBlockId;
	}

	function removeWidgetBlock(panelId: PanelInstanceId, blockId: BlockId): void {
		const entity = workspace.value.blocksById[blockId];
		if (!entity) return;
		if (
			panelId === 'me' &&
			(ME_REQUIRED_WIDGET_TYPES as readonly WidgetTypeId[]).includes(entity.widgetType)
		) {
			return;
		}

		const inner = workspace.value.panelInnerLayouts[panelId];
		if (!inner || inner.mode === 'monolithic') return;

		const nextBlocksById = { ...workspace.value.blocksById };
		delete nextBlocksById[blockId];

		const strippedInner: PanelInnerLayout =
			inner.mode === 'flow-board'
				? {
						...inner,
						rows: inner.rows.map((r) => ({
							...r,
							columns: r.columns.map((c) => ({
								...c,
								blockIds: c.blockIds.filter((id) => id !== blockId),
							})),
						})),
					}
				: {
						...inner,
						placements: inner.placements.filter((p) => p.blockId !== blockId),
					};

		const claimed = new Set<BlockId>();
		const normalizedBoard = normalizeInnerLayout(strippedInner, nextBlocksById, claimed);

		commitWorkspaceMutation(
			{
				...workspace.value,
				blocksById: nextBlocksById,
				panelInnerLayouts: {
					...workspace.value.panelInnerLayouts,
					[panelId]: normalizedBoard,
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function switchPanelInnerMode(
		panelId: PanelInstanceId,
		targetMode: 'flow-board' | 'bento-grid'
	): void {
		const inner = workspace.value.panelInnerLayouts[panelId];
		if (!inner || inner.mode === 'monolithic' || inner.mode === targetMode) return;

		let converted: PanelInnerLayout;
		if (targetMode === 'bento-grid' && inner.mode === 'flow-board') {
			const placements: GridBlockPlacement[] = [];
			let cursorRow = 1;
			const totalCols = 12;

			for (const row of inner.rows) {
				let cursorCol = 1;
				let rowMaxSpan = 2;
				for (let cIdx = 0; cIdx < row.columns.length; cIdx++) {
					const col = row.columns[cIdx];
					const ratio = row.ratios[cIdx] ?? 1 / Math.max(1, row.columns.length);
					const colSpan =
						cIdx === row.columns.length - 1
							? Math.max(2, totalCols - cursorCol + 1)
							: Math.max(2, Math.min(totalCols - cursorCol, Math.round(totalCols * ratio)));

					let stackRow = cursorRow;
					for (const bId of col.blockIds) {
						const entity = workspace.value.blocksById[bId];
						const wDesc = entity ? GLOBAL_WIDGET_REGISTRY[entity.widgetType] : null;
						const rSpan = wDesc ? wDesc.defaultRowSpan : 2;
						placements.push({
							blockId: bId,
							colStart: cursorCol,
							colSpan,
							rowStart: stackRow,
							rowSpan: rSpan,
						});
						stackRow += rSpan;
					}
					rowMaxSpan = Math.max(rowMaxSpan, stackRow - cursorRow);
					cursorCol = Math.min(totalCols, cursorCol + colSpan);
				}
				cursorRow += rowMaxSpan;
			}

			const bento: BentoGridInnerLayout = {
				mode: 'bento-grid',
				columns: totalCols,
				rowUnitPx: 36,
				gapPx: inner.gapPx,
				placements,
			};
			converted = bento;
		} else if (targetMode === 'flow-board' && inner.mode === 'bento-grid') {
			const ordered = [...inner.placements].sort((a, b) =>
				a.rowStart !== b.rowStart ? a.rowStart - b.rowStart : a.colStart - b.colStart
			);
			const groupedRows: FlowBoardInnerLayout['rows'] = [];
			for (const p of ordered) {
				groupedRows.push({
					id: createLayoutUid('row'),
					ratios: [1],
					columns: [{ id: createLayoutUid('col'), blockIds: [p.blockId] }],
				});
			}
			converted = {
				mode: 'flow-board',
				variant: 'notion-stack',
				gapPx: inner.gapPx,
				rows: groupedRows,
			};
		} else {
			return;
		}

		commitWorkspaceMutation(
			{
				...workspace.value,
				panelInnerLayouts: {
					...workspace.value.panelInnerLayouts,
					[panelId]: converted,
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function setBentoBlockSpan(
		panelId: PanelInstanceId,
		blockId: BlockId,
		colSpan: number,
		rowSpan: number
	): void {
		const inner = workspace.value.panelInnerLayouts[panelId];
		if (!inner || inner.mode !== 'bento-grid') return;

		let changed = false;
		const nextPlacements = inner.placements.map((p) => {
			if (p.blockId !== blockId) return p;
			const nextColSpan = Math.max(3, Math.min(inner.columns, Math.round(colSpan)));
			const nextColStart = Math.max(1, Math.min(inner.columns - nextColSpan + 1, p.colStart));
			const nextRowSpan = Math.max(2, Math.min(10, Math.round(rowSpan)));
			if (
				nextColSpan !== p.colSpan ||
				nextColStart !== p.colStart ||
				nextRowSpan !== p.rowSpan
			) {
				changed = true;
			}
			return {
				...p,
				colStart: nextColStart,
				colSpan: nextColSpan,
				rowSpan: nextRowSpan,
			};
		});

		if (!changed) return;
		commitWorkspaceMutation(
			{
				...workspace.value,
				panelInnerLayouts: {
					...workspace.value.panelInnerLayouts,
					[panelId]: {
						...inner,
						placements: nextPlacements,
					},
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function updateBentoBlockSpan(
		panelId: PanelInstanceId,
		blockId: BlockId,
		deltaColSpan: number,
		deltaRowSpan: number
	): void {
		const inner = workspace.value.panelInnerLayouts[panelId];
		if (!inner || inner.mode !== 'bento-grid') return;

		let changed = false;
		const nextPlacements = inner.placements.map((p) => {
			if (p.blockId !== blockId) return p;
			const nextColSpan = Math.max(2, Math.min(inner.columns, p.colSpan + deltaColSpan));
			const nextColStart = Math.max(1, Math.min(inner.columns - nextColSpan + 1, p.colStart));
			const nextRowSpan = Math.max(1, Math.min(12, p.rowSpan + deltaRowSpan));
			if (
				nextColSpan !== p.colSpan ||
				nextColStart !== p.colStart ||
				nextRowSpan !== p.rowSpan
			) {
				changed = true;
			}
			return {
				...p,
				colStart: nextColStart,
				colSpan: nextColSpan,
				rowSpan: nextRowSpan,
			};
		});

		if (!changed) return;
		commitWorkspaceMutation(
			{
				...workspace.value,
				panelInnerLayouts: {
					...workspace.value.panelInnerLayouts,
					[panelId]: {
						...inner,
						placements: nextPlacements,
					},
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function updateBlockState(blockId: BlockId, statePatch: JsonObject): void {
		const entity = workspace.value.blocksById[blockId];
		if (!entity) return;
		const desc = GLOBAL_WIDGET_REGISTRY[entity.widgetType];
		const merged = desc.sanitizeState({ ...entity.state, ...statePatch });

		commitWorkspaceMutation(
			{
				...workspace.value,
				blocksById: {
					...workspace.value.blocksById,
					[blockId]: { ...entity, state: merged },
				},
			},
			{ recordUndo: false, immediatePersist: false }
		);
	}

	function toggleBlockCollapsed(blockId: BlockId): void {
		const entity = workspace.value.blocksById[blockId];
		if (!entity) return;
		commitWorkspaceMutation(
			{
				...workspace.value,
				blocksById: {
					...workspace.value.blocksById,
					[blockId]: { ...entity, collapsed: !entity.collapsed },
				},
			},
			{ recordUndo: false, immediatePersist: false }
		);
	}

	function createCustomBoardPanel(
		title: string,
		allowedScenes: SceneId[] = ['lobby', 'room', 'game']
	): CustomPanelId {
		const panelId = `board:${createLayoutUid('panel')}` as CustomPanelId;
		const safeTitle = title.trim().slice(0, 40) || '커스텀 위젯 보드';
		const safeScenes: SceneId[] =
			allowedScenes.length > 0 ? [...allowedScenes] : ['lobby', 'room', 'game'];

		const nextCustomPanels: Record<CustomPanelId, CustomPanelMeta> = {
			...workspace.value.customPanels,
			[panelId]: {
				id: panelId,
				title: safeTitle,
				iconClass: 'mgc_grid_line',
				allowedScenes: safeScenes,
				createdAt: Date.now(),
			},
		};

		const nextScenes = { ...workspace.value.scenes };
		for (const scene of safeScenes) {
			const sceneState = nextScenes[scene];
			const newLeaf: LayoutNode = {
				id: createLayoutUid('leaf'),
				type: 'leaf',
				tabs: [panelId],
				activeTab: panelId,
				locked: false,
			};
			const validSet = new Set<PanelInstanceId>([
				...BUILTIN_PANEL_IDS,
				...(Object.keys(nextCustomPanels) as CustomPanelId[]),
			]);
			const nextRoot =
				normalizeOuterTree(
					{
						id: createLayoutUid('split'),
						type: 'split',
						direction: 'row',
						sizes: [0.76, 0.24],
						children: [sceneState.root, newLeaf],
					},
					validSet
				) ?? sceneState.root;
			nextScenes[scene] = { ...sceneState, root: nextRoot };
		}

		commitWorkspaceMutation(
			{
				...workspace.value,
				scenes: nextScenes,
				customPanels: nextCustomPanels,
				panelInnerLayouts: {
					...workspace.value.panelInnerLayouts,
					[panelId]: {
						mode: 'flow-board',
						variant: 'notion-stack',
						gapPx: 8,
						rows: [],
					},
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
		return panelId;
	}

	function removeCustomBoardPanel(panelId: CustomPanelId): void {
		if (!workspace.value.customPanels[panelId]) return;

		const nextCustomPanels = { ...workspace.value.customPanels };
		delete nextCustomPanels[panelId];

		const nextInnerLayouts = { ...workspace.value.panelInnerLayouts };
		const removingInner = nextInnerLayouts[panelId];
		delete nextInnerLayouts[panelId];

		const nextBlocksById = { ...workspace.value.blocksById };
		if (removingInner && removingInner.mode === 'flow-board') {
			for (const row of removingInner.rows) {
				for (const col of row.columns) {
					for (const bId of col.blockIds) {
						delete nextBlocksById[bId];
					}
				}
			}
		} else if (removingInner && removingInner.mode === 'bento-grid') {
			for (const p of removingInner.placements) {
				delete nextBlocksById[p.blockId];
			}
		}

		const nextScenes = { ...workspace.value.scenes };
		for (const scene of ['lobby', 'room', 'game'] as const) {
			const validSet = new Set<PanelInstanceId>();
			for (const bId of BUILTIN_PANEL_IDS) {
				const d = resolvePanelDescriptor(bId, nextCustomPanels);
				if (d && d.allowedScenes.includes(scene)) validSet.add(bId);
			}
			for (const cId of Object.keys(nextCustomPanels) as CustomPanelId[]) {
				const d = resolvePanelDescriptor(cId, nextCustomPanels);
				if (d && d.allowedScenes.includes(scene)) validSet.add(cId);
			}
			const sceneState = nextScenes[scene];
			const nextCollapsed = { ...sceneState.collapsedPanels };
			delete nextCollapsed[panelId];
			nextScenes[scene] = {
				root:
					normalizeOuterTree(sceneState.root, validSet) ??
					createDefaultSceneTree(scene).root,
				collapsedPanels: nextCollapsed,
			};
		}

		commitWorkspaceMutation(
			{
				scenes: nextScenes,
				blocksById: nextBlocksById,
				panelInnerLayouts: nextInnerLayouts,
				customPanels: nextCustomPanels,
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function savePreset(name: string): SavedLayoutPreset {
		const id = createLayoutUid('preset');
		const preset: SavedLayoutPreset = {
			id,
			name: name.trim().slice(0, 40) || '내 레이아웃',
			savedAt: Date.now(),
			serializedWorkspace: serializeWorkspaceEnvelope(workspace.value),
		};
		customPresets.value = {
			...customPresets.value,
			[id]: preset,
		};
		persistPresets();
		return preset;
	}

	function loadPreset(presetId: string): boolean {
		const target = customPresets.value[presetId];
		if (!target) return false;
		const hydrated = hydrateLayoutWorkspace(target.serializedWorkspace);
		commitWorkspaceMutation(hydrated, { recordUndo: true, immediatePersist: true });
		return true;
	}

	function deletePreset(presetId: string): void {
		if (!customPresets.value[presetId]) return;
		const next = { ...customPresets.value };
		delete next[presetId];
		customPresets.value = next;
		persistPresets();
	}

	function resetCurrentSceneToDefault(): void {
		const scene = currentScene.value;
		commitWorkspaceMutation(
			{
				...workspace.value,
				scenes: {
					...workspace.value.scenes,
					[scene]: createDefaultSceneTree(scene),
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function resetAllToDefault(): void {
		commitWorkspaceMutation(createDefaultWorkspaceV2(), {
			recordUndo: true,
			immediatePersist: true,
		});
	}

	const allPanelsLocked = computed<boolean>(() => {
		const leaves = projection.value.leaves;
		if (leaves.length === 0) return false;
		return leaves.every((l) => l.locked);
	});

	function toggleGridGuide(force?: boolean): void {
		showGridGuide.value = typeof force === 'boolean' ? force : !showGridGuide.value;
	}

	function setGutterPreset(preset: GutterPreset): void {
		if (gutterPreset.value === preset) return;
		gutterPreset.value = preset;
		recomputeProjection();
	}

	function toggleMaximizePanel(panelId: PanelInstanceId): void {
		maximizedPanelId.value = maximizedPanelId.value === panelId ? null : panelId;
		recomputeProjection();
	}

	function toggleLeafLock(leafId: string, force?: boolean): void {
		const scene = currentScene.value;
		const sceneState = workspace.value.scenes[scene];
		const nextRoot = toggleLeafLockedInTree(sceneState.root, leafId, force);
		commitWorkspaceMutation(
			{
				...workspace.value,
				scenes: {
					...workspace.value.scenes,
					[scene]: { ...sceneState, root: nextRoot },
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function setAllPanelsLocked(locked: boolean): void {
		const scene = currentScene.value;
		const sceneState = workspace.value.scenes[scene];
		const nextRoot = setAllLeavesLockedInTree(sceneState.root, locked);
		commitWorkspaceMutation(
			{
				...workspace.value,
				scenes: {
					...workspace.value.scenes,
					[scene]: { ...sceneState, root: nextRoot },
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function equalizeCurrentSceneSplits(): void {
		const scene = currentScene.value;
		const sceneState = workspace.value.scenes[scene];
		const nextRoot = equalizeAllSplits(sceneState.root);
		commitWorkspaceMutation(
			{
				...workspace.value,
				scenes: {
					...workspace.value.scenes,
					[scene]: { ...sceneState, root: nextRoot },
				},
			},
			{ recordUndo: true, immediatePersist: true }
		);
	}

	function splitPanelQuick(
		referencePanelId: PanelInstanceId,
		direction: SplitDirection
	): CustomPanelId | null {
		const leafSlot = projection.value.leaves.find((l) => l.tabs.includes(referencePanelId));
		if (!leafSlot || leafSlot.locked) return null;
		const zone: DropZone5 = direction === 'row' ? 'right' : 'bottom';
		const count = Object.keys(workspace.value.customPanels).length + 1;
		const newBoardId = createCustomBoardPanel(`위젯 보드 ${count}`, [currentScene.value]);
		if (canDockPanelAt(newBoardId, leafSlot.leafId, zone)) {
			dockOrSwapPanel(newBoardId, leafSlot.leafId, zone);
		}
		return newBoardId;
	}

	function exportWorkspaceJson(): string {
		const parsed = JSON.parse(serializeWorkspaceEnvelope(workspace.value));
		return JSON.stringify(parsed, null, 2);
	}

	function importWorkspaceJson(rawJson: string): { ok: boolean; error?: string } {
		try {
			const parsed: unknown = JSON.parse(rawJson);
			if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
				return { ok: false, error: '올바른 JSON 객체 형식이 아닙니다.' };
			}
		} catch {
			return { ok: false, error: 'JSON 파싱에 실패했습니다.' };
		}
		const hydrated = hydrateLayoutWorkspace(rawJson);
		maximizedPanelId.value = null;
		commitWorkspaceMutation(hydrated, { recordUndo: true, immediatePersist: true });
		return { ok: true };
	}

	function undoLayout(): boolean {
		const prev = undoStack.pop();
		undoCount.value = undoStack.length;
		if (!prev) return false;
		redoStack.push(workspace.value);
		if (redoStack.length > MAX_UNDO_HISTORY) {
			redoStack.shift();
		}
		redoCount.value = redoStack.length;
		workspace.value = prev;
		recomputeProjection();
		flushPersist();
		return true;
	}

	function redoLayout(): boolean {
		const next = redoStack.pop();
		redoCount.value = redoStack.length;
		if (!next) return false;
		undoStack.push(workspace.value);
		if (undoStack.length > MAX_UNDO_HISTORY) {
			undoStack.shift();
		}
		undoCount.value = undoStack.length;
		workspace.value = next;
		recomputeProjection();
		flushPersist();
		return true;
	}

	function attachCoordinator(coordinator: LayoutPointerCoordinator): void {
		attachedCoordinators.add(coordinator);
	}

	function detachCoordinator(coordinator: LayoutPointerCoordinator): void {
		attachedCoordinators.delete(coordinator);
	}

	function disposeStore(): void {
		if (persistTimerId !== null) {
			window.clearTimeout(persistTimerId);
			persistTimerId = null;
		}
		for (const coord of attachedCoordinators) {
			coord.dispose();
		}
		attachedCoordinators.clear();
		resizeBaseWorkspace = null;
	}

	watch(currentScene, () => {
		maximizedPanelId.value = null;
		for (const coord of attachedCoordinators) {
			coord.onSceneChanged();
		}
		recomputeProjection();
	});

	watch(isShopOpen, (open) => {
		syncShopTabFocus(open);
	});

	watch(runtimeVisiblePanels, () => {
		recomputeProjection();
	});

	return {
		workspace,
		editMode,
		allowTabStacking,
		blockBoundaryMode,
		containerWidth,
		containerHeight,
		currentScene,
		isShopOpen,
		runtimeVisiblePanels,
		projection,
		activeSession,
		customPresets,
		undoCount,
		redoCount,
		showGridGuide,
		gutterPreset,
		gutterPx,
		maximizedPanelId,
		allPanelsLocked,
		setContainerSize,
		setSceneOverride,
		toggleEditMode,
		toggleGridGuide,
		setGutterPreset,
		toggleMaximizePanel,
		toggleLeafLock,
		setAllPanelsLocked,
		equalizeCurrentSceneSplits,
		splitPanelQuick,
		exportWorkspaceJson,
		importWorkspaceJson,
		setBlockBoundaryMode,
		setActiveSession,
		setActiveTab,
		canDockPanelAt,
		dockOrSwapPanel,
		applyLiveOuterSashResize,
		applyLiveInnerGutterResize,
		rollbackLiveResize,
		commitResizeEnd,
		togglePanelCollapsed,
		moveBlock,
		addWidgetBlock,
		removeWidgetBlock,
		switchPanelInnerMode,
		setBentoBlockSpan,
		updateBentoBlockSpan,
		updateBlockState,
		toggleBlockCollapsed,
		createCustomBoardPanel,
		removeCustomBoardPanel,
		savePreset,
		loadPreset,
		deletePreset,
		resetCurrentSceneToDefault,
		resetAllToDefault,
		undoLayout,
		redoLayout,
		flushPersist,
		attachCoordinator,
		detachCoordinator,
		disposeStore,
	};
});
