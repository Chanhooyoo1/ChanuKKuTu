import type {
	BlockEntity,
	BlockId,
	CustomPanelId,
	CustomPanelMeta,
	FlowBoardInnerLayout,
	LayoutNode,
	LayoutWorkspaceV2,
	MeWidgetTypeId,
	PanelInnerLayout,
	PanelInstanceId,
	SceneId,
	SceneLayoutState,
	StoredLayoutEnvelopeV2,
	WidgetTypeId,
} from './layoutTypes';
import {
	BUILTIN_PANEL_IDS,
	BUILTIN_PANEL_REGISTRY,
	GLOBAL_WIDGET_REGISTRY,
	isBlockId,
	isBuiltinPanelId,
	isCustomPanelId,
	isRegisteredWidgetType,
	ME_REQUIRED_WIDGET_TYPES,
	resolvePanelDescriptor,
} from './registries';
import {
	createLayoutUid,
	normalizeInnerLayout,
	normalizeOuterTree,
	normalizeRatios,
} from './layoutEngine';

export const LAYOUT_STORAGE_KEY = 'kkutu_custom_layout';

function isRecord(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const DEFAULT_ME_BLOCK_IDS: Record<MeWidgetTypeId, BlockId> = {
	'me:avatar': 'blk_me_avatar_default',
	'me:level-exp': 'blk_me_level_exp_default',
	'me:record-summary': 'blk_me_record_summary_default',
	'me:okg-gauge': 'blk_me_okg_gauge_default',
};

export function createDefaultSceneTree(scene: SceneId): SceneLayoutState {
	if (scene === 'lobby') {
		return {
			collapsedPanels: {},
			root: {
				id: 'split_lobby_root',
				type: 'split',
				direction: 'row',
				sizes: [0.24, 0.76],
				children: [
					{
						id: 'split_lobby_left',
						type: 'split',
						direction: 'col',
						sizes: [0.62, 0.38],
						children: [
							{
								id: 'leaf_lobby_users',
								type: 'leaf',
								tabs: ['userList'],
								activeTab: 'userList',
								locked: false,
							},
							{
								id: 'leaf_lobby_me',
								type: 'leaf',
								tabs: ['me'],
								activeTab: 'me',
								locked: false,
							},
						],
					},
					{
						id: 'split_lobby_main',
						type: 'split',
						direction: 'col',
						sizes: [0.62, 0.38],
						children: [
							{
								id: 'leaf_lobby_rooms',
								type: 'leaf',
								tabs: ['roomList', 'shop'],
								activeTab: 'roomList',
								locked: false,
							},
							{
								id: 'leaf_lobby_chat',
								type: 'leaf',
								tabs: ['chat'],
								activeTab: 'chat',
								locked: false,
							},
						],
					},
				],
			},
		};
	}

	if (scene === 'room') {
		return {
			collapsedPanels: {},
			root: {
				id: 'split_room_root',
				type: 'split',
				direction: 'col',
				sizes: [0.66, 0.34],
				children: [
					{
						id: 'leaf_room_waiting',
						type: 'leaf',
						tabs: ['roomWaiting'],
						activeTab: 'roomWaiting',
						locked: false,
					},
					{
						id: 'split_room_bottom',
						type: 'split',
						direction: 'row',
						sizes: [0.26, 0.74],
						children: [
							{
								id: 'leaf_room_me',
								type: 'leaf',
								tabs: ['me'],
								activeTab: 'me',
								locked: false,
							},
							{
								id: 'leaf_room_chat',
								type: 'leaf',
								tabs: ['chat'],
								activeTab: 'chat',
								locked: false,
							},
						],
					},
				],
			},
		};
	}

	return {
		collapsedPanels: {},
		root: {
			id: 'split_game_root',
			type: 'split',
			direction: 'col',
			sizes: [0.58, 0.42],
			children: [
				{
					id: 'leaf_game_stage',
					type: 'leaf',
					tabs: ['gameStage'],
					activeTab: 'gameStage',
					locked: false,
				},
				{
					id: 'leaf_game_chat',
					type: 'leaf',
					tabs: ['chat'],
					activeTab: 'chat',
					locked: false,
				},
			],
		},
	};
}

export function createDefaultMeInnerLayout(): {
	blocks: Record<BlockId, BlockEntity>;
	layout: FlowBoardInnerLayout;
} {
	const blocks: Record<BlockId, BlockEntity> = {};
	for (const wType of ME_REQUIRED_WIDGET_TYPES) {
		const id = DEFAULT_ME_BLOCK_IDS[wType];
		const desc = GLOBAL_WIDGET_REGISTRY[wType];
		blocks[id] = {
			id,
			widgetType: wType,
			collapsed: false,
			heightMode: 'auto',
			state: desc.createDefaultState(),
		};
	}

	const layout: FlowBoardInnerLayout = {
		mode: 'flow-board',
		variant: 'notion-stack',
		gapPx: 8,
		rows: [
			{
				id: 'row_me_top',
				ratios: [0.42, 0.58],
				columns: [
					{
						id: 'col_me_avatar',
						blockIds: [DEFAULT_ME_BLOCK_IDS['me:avatar']],
					},
					{
						id: 'col_me_stats',
						blockIds: [
							DEFAULT_ME_BLOCK_IDS['me:level-exp'],
							DEFAULT_ME_BLOCK_IDS['me:record-summary'],
						],
					},
				],
			},
			{
				id: 'row_me_bottom',
				ratios: [1],
				columns: [
					{
						id: 'col_me_okg',
						blockIds: [DEFAULT_ME_BLOCK_IDS['me:okg-gauge']],
					},
				],
			},
		],
	};

	return { blocks, layout };
}

export function createDefaultWorkspaceV2(): LayoutWorkspaceV2 {
	const meDefaults = createDefaultMeInnerLayout();
	const panelInnerLayouts: Partial<Record<PanelInstanceId, PanelInnerLayout>> = {
		userList: { mode: 'monolithic' },
		roomList: { mode: 'monolithic' },
		shop: { mode: 'monolithic' },
		roomWaiting: { mode: 'monolithic' },
		gameStage: { mode: 'monolithic' },
		chat: { mode: 'monolithic' },
		me: meDefaults.layout,
	};

	return {
		scenes: {
			lobby: createDefaultSceneTree('lobby'),
			room: createDefaultSceneTree('room'),
			game: createDefaultSceneTree('game'),
		},
		blocksById: meDefaults.blocks,
		panelInnerLayouts,
		customPanels: {},
	};
}

function parseUntrustedLayoutNode(raw: unknown): LayoutNode | null {
	if (!isRecord(raw)) return null;
	if (raw.type === 'leaf' && Array.isArray(raw.tabs)) {
		const tabs = raw.tabs.filter(
			(t): t is PanelInstanceId =>
				typeof t === 'string' && (isBuiltinPanelId(t) || isCustomPanelId(t))
		);
		if (tabs.length === 0) return null;
		const activeTab =
			typeof raw.activeTab === 'string' && tabs.includes(raw.activeTab as PanelInstanceId)
				? (raw.activeTab as PanelInstanceId)
				: tabs[0];
		return {
			id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : createLayoutUid('leaf'),
			type: 'leaf',
			tabs,
			activeTab,
			locked: Boolean(raw.locked),
		};
	}

	if (raw.type === 'split' && Array.isArray(raw.children)) {
		const children: LayoutNode[] = [];
		for (const rawChild of raw.children) {
			const parsed = parseUntrustedLayoutNode(rawChild);
			if (parsed) children.push(parsed);
		}
		if (children.length === 0) return null;
		const rawSizes = Array.isArray(raw.sizes)
			? raw.sizes.map((s) => (typeof s === 'number' ? s : 1))
			: [];
		return {
			id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : createLayoutUid('split'),
			type: 'split',
			direction: raw.direction === 'col' ? 'col' : 'row',
			sizes: normalizeRatios(rawSizes, children.length),
			children,
		};
	}

	return null;
}

function ensureMandatoryPanelsInScene(
	root: LayoutNode,
	scene: SceneId,
	validPanelsInScene: ReadonlySet<PanelInstanceId>
): LayoutNode {
	const present = new Set<PanelInstanceId>();
	const collect = (n: LayoutNode): void => {
		if (n.type === 'leaf') {
			n.tabs.forEach((t) => present.add(t));
			return;
		}
		n.children.forEach(collect);
	};
	collect(root);

	let patchedRoot: LayoutNode = root;
	for (const builtinId of BUILTIN_PANEL_IDS) {
		const desc = BUILTIN_PANEL_REGISTRY[builtinId];
		if (!desc.mandatoryInScenes.includes(scene)) continue;
		if (present.has(builtinId)) continue;

		const recoveredLeaf: LayoutNode = {
			id: createLayoutUid('leaf_recovered'),
			type: 'leaf',
			tabs: [builtinId],
			activeTab: builtinId,
			locked: false,
		};
		patchedRoot = {
			id: createLayoutUid('split_recovered'),
			type: 'split',
			direction: 'col',
			sizes: builtinId === 'chat' ? [0.7, 0.3] : [0.68, 0.32],
			children: builtinId === 'chat' ? [patchedRoot, recoveredLeaf] : [recoveredLeaf, patchedRoot],
		};
	}

	return normalizeOuterTree(patchedRoot, validPanelsInScene) ?? createDefaultSceneTree(scene).root;
}

function parseUntrustedInnerLayout(rawInner: unknown): PanelInnerLayout | null {
	if (!isRecord(rawInner)) return null;
	if (rawInner.mode === 'monolithic') return { mode: 'monolithic' };
	if (rawInner.mode === 'flow-board' && Array.isArray(rawInner.rows)) {
		const rows = rawInner.rows.filter(isRecord).map((r) => ({
			id: typeof r.id === 'string' && r.id.length > 0 ? r.id : createLayoutUid('row'),
			ratios: Array.isArray(r.ratios)
				? r.ratios.map((n) => (typeof n === 'number' ? n : 1))
				: [],
			columns: Array.isArray(r.columns)
				? r.columns.filter(isRecord).map((c) => ({
						id: typeof c.id === 'string' && c.id.length > 0 ? c.id : createLayoutUid('col'),
						title: typeof c.title === 'string' ? c.title.slice(0, 40) : undefined,
						minWidthPx:
							typeof c.minWidthPx === 'number' && Number.isFinite(c.minWidthPx)
								? c.minWidthPx
								: undefined,
						blockIds: Array.isArray(c.blockIds)
							? c.blockIds.filter((id): id is BlockId => isBlockId(id))
							: [],
					}))
				: [],
		}));
		return {
			mode: 'flow-board',
			variant: rawInner.variant === 'trello-columns' ? 'trello-columns' : 'notion-stack',
			gapPx: typeof rawInner.gapPx === 'number' ? rawInner.gapPx : 8,
			rows,
		};
	}
	if (rawInner.mode === 'bento-grid' && Array.isArray(rawInner.placements)) {
		return {
			mode: 'bento-grid',
			columns: typeof rawInner.columns === 'number' ? rawInner.columns : 12,
			rowUnitPx: typeof rawInner.rowUnitPx === 'number' ? rawInner.rowUnitPx : 36,
			gapPx: typeof rawInner.gapPx === 'number' ? rawInner.gapPx : 8,
			placements: rawInner.placements
				.filter(isRecord)
				.filter((p): p is Record<string, unknown> & { blockId: BlockId } => isBlockId(p.blockId))
				.map((p) => ({
					blockId: p.blockId,
					colStart: typeof p.colStart === 'number' ? p.colStart : 1,
					colSpan: typeof p.colSpan === 'number' ? p.colSpan : 6,
					rowStart: typeof p.rowStart === 'number' ? p.rowStart : 1,
					rowSpan: typeof p.rowSpan === 'number' ? p.rowSpan : 2,
				})),
		};
	}
	return null;
}

export function hydrateLayoutWorkspace(rawJsonString: string | null): LayoutWorkspaceV2 {
	const defaults = createDefaultWorkspaceV2();
	if (!rawJsonString) return defaults;

	let parsedEnvelope: unknown;
	try {
		parsedEnvelope = JSON.parse(rawJsonString);
	} catch {
		return defaults;
	}

	if (!isRecord(parsedEnvelope)) return defaults;

	const rawPayload = isRecord(parsedEnvelope.payload)
		? parsedEnvelope.payload
		: parsedEnvelope;

	const customPanels: Record<CustomPanelId, CustomPanelMeta> = {};
	if (isRecord(rawPayload.customPanels)) {
		for (const [key, val] of Object.entries(rawPayload.customPanels)) {
			if (!isCustomPanelId(key) || !isRecord(val)) continue;
			const scenes = Array.isArray(val.allowedScenes)
				? val.allowedScenes.filter(
						(s): s is SceneId => s === 'lobby' || s === 'room' || s === 'game'
					)
				: (['lobby', 'room', 'game'] as SceneId[]);
			customPanels[key] = {
				id: key,
				title:
					typeof val.title === 'string' && val.title.trim().length > 0
						? val.title.slice(0, 40)
						: '커스텀 보드',
				iconClass: typeof val.iconClass === 'string' ? val.iconClass : 'mgc_grid_line',
				allowedScenes: scenes.length > 0 ? scenes : ['lobby', 'room', 'game'],
				createdAt:
					typeof val.createdAt === 'number' && Number.isFinite(val.createdAt)
						? val.createdAt
						: Date.now(),
			};
		}
	}

	const blocksById: Record<BlockId, BlockEntity> = {};
	if (isRecord(rawPayload.blocksById)) {
		for (const [bKey, bVal] of Object.entries(rawPayload.blocksById)) {
			if (!isBlockId(bKey) || !isRecord(bVal)) continue;
			if (!isRegisteredWidgetType(bVal.widgetType)) continue;
			const wDesc = GLOBAL_WIDGET_REGISTRY[bVal.widgetType];
			blocksById[bKey] = {
				id: bKey,
				widgetType: bVal.widgetType,
				collapsed: Boolean(bVal.collapsed),
				heightMode: bVal.heightMode === 'fill' ? 'fill' : 'auto',
				state: wDesc.sanitizeState(bVal.state),
			};
		}
	}

	const rawInnerMap = isRecord(rawPayload.panelInnerLayouts) ? rawPayload.panelInnerLayouts : {};
	const hydratedInnerLayouts: Partial<Record<PanelInstanceId, PanelInnerLayout>> = {};
	const globallyClaimedBlocks = new Set<BlockId>();

	for (const builtinId of BUILTIN_PANEL_IDS) {
		if (builtinId !== 'me') {
			hydratedInnerLayouts[builtinId] = { mode: 'monolithic' };
		}
	}

	const parsedMeInner = parseUntrustedInnerLayout(rawInnerMap.me);
	if (parsedMeInner && parsedMeInner.mode !== 'monolithic') {
		hydratedInnerLayouts.me = normalizeInnerLayout(parsedMeInner, blocksById, globallyClaimedBlocks);
	} else {
		const meDefault = createDefaultMeInnerLayout();
		for (const [bId, entity] of Object.entries(meDefault.blocks) as [BlockId, BlockEntity][]) {
			blocksById[bId] = entity;
		}
		hydratedInnerLayouts.me = normalizeInnerLayout(
			meDefault.layout,
			blocksById,
			globallyClaimedBlocks
		);
	}

	const presentWidgetTypesInWorkspace = new Set<WidgetTypeId>();
	for (const bId of globallyClaimedBlocks) {
		const entity = blocksById[bId];
		if (entity) presentWidgetTypesInWorkspace.add(entity.widgetType);
	}

	for (const reqWidget of ME_REQUIRED_WIDGET_TYPES) {
		if (presentWidgetTypesInWorkspace.has(reqWidget)) continue;
		const recoveredId = createLayoutUid('blk') as BlockId;
		const wDesc = GLOBAL_WIDGET_REGISTRY[reqWidget];
		blocksById[recoveredId] = {
			id: recoveredId,
			widgetType: reqWidget,
			collapsed: false,
			heightMode: 'auto',
			state: wDesc.createDefaultState(),
		};
		globallyClaimedBlocks.add(recoveredId);
		const currentMe = hydratedInnerLayouts.me;
		if (currentMe && currentMe.mode === 'flow-board') {
			currentMe.rows.push({
				id: createLayoutUid('row'),
				ratios: [1],
				columns: [{ id: createLayoutUid('col'), blockIds: [recoveredId] }],
			});
		} else if (currentMe && currentMe.mode === 'bento-grid') {
			const maxEndRow = currentMe.placements.reduce(
				(acc, p) => Math.max(acc, p.rowStart + p.rowSpan),
				1
			);
			currentMe.placements.push({
				blockId: recoveredId,
				colStart: 1,
				colSpan: Math.min(currentMe.columns, wDesc.defaultColSpan),
				rowStart: maxEndRow,
				rowSpan: wDesc.defaultRowSpan,
			});
		}
	}

	for (const customId of Object.keys(customPanels) as CustomPanelId[]) {
		const parsedCustom = parseUntrustedInnerLayout(rawInnerMap[customId]);
		if (parsedCustom && parsedCustom.mode !== 'monolithic') {
			hydratedInnerLayouts[customId] = normalizeInnerLayout(
				parsedCustom,
				blocksById,
				globallyClaimedBlocks
			);
		} else {
			hydratedInnerLayouts[customId] = {
				mode: 'flow-board',
				variant: 'notion-stack',
				gapPx: 8,
				rows: [],
			};
		}
	}

	const garbageCollectedBlocks: Record<BlockId, BlockEntity> = {};
	for (const claimedId of globallyClaimedBlocks) {
		if (blocksById[claimedId]) {
			garbageCollectedBlocks[claimedId] = blocksById[claimedId];
		}
	}

	const rawScenes = isRecord(rawPayload.scenes) ? rawPayload.scenes : {};
	const scenes = {} as Record<SceneId, SceneLayoutState>;

	for (const scene of ['lobby', 'room', 'game'] as const) {
		const validPanelsInScene = new Set<PanelInstanceId>();
		for (const bId of BUILTIN_PANEL_IDS) {
			if (BUILTIN_PANEL_REGISTRY[bId].allowedScenes.includes(scene)) {
				validPanelsInScene.add(bId);
			}
		}
		for (const cId of Object.keys(customPanels) as CustomPanelId[]) {
			const desc = resolvePanelDescriptor(cId, customPanels);
			if (desc && desc.allowedScenes.includes(scene)) {
				validPanelsInScene.add(cId);
			}
		}

		const rawSceneObj = isRecord(rawScenes[scene]) ? rawScenes[scene] : null;
		const parsedRoot = rawSceneObj ? parseUntrustedLayoutNode(rawSceneObj.root) : null;
		const normalizedRoot = parsedRoot
			? normalizeOuterTree(parsedRoot, validPanelsInScene)
			: null;
		const healedRoot = ensureMandatoryPanelsInScene(
			normalizedRoot ?? createDefaultSceneTree(scene).root,
			scene,
			validPanelsInScene
		);

		const collapsedPanels: SceneLayoutState['collapsedPanels'] = {};
		if (rawSceneObj && isRecord(rawSceneObj.collapsedPanels)) {
			for (const [pKey, meta] of Object.entries(rawSceneObj.collapsedPanels)) {
				const pId = pKey as PanelInstanceId;
				if (!validPanelsInScene.has(pId) || !isRecord(meta)) continue;
				const desc = resolvePanelDescriptor(pId, customPanels);
				if (desc && desc.mandatoryInScenes.includes(scene)) continue;
				collapsedPanels[pId] = {
					previousLeafId: typeof meta.previousLeafId === 'string' ? meta.previousLeafId : '',
					previousRatio:
						typeof meta.previousRatio === 'number' && Number.isFinite(meta.previousRatio)
							? Math.max(0.1, Math.min(0.9, meta.previousRatio))
							: 0.3,
				};
			}
		}

		scenes[scene] = {
			root: healedRoot,
			collapsedPanels,
		};
	}

	return {
		scenes,
		blocksById: garbageCollectedBlocks,
		panelInnerLayouts: hydratedInnerLayouts,
		customPanels,
	};
}

export function serializeWorkspaceEnvelope(workspace: LayoutWorkspaceV2): string {
	const envelope: StoredLayoutEnvelopeV2 = {
		schemaVersion: 2,
		savedAt: Date.now(),
		payload: workspace,
	};
	return JSON.stringify(envelope);
}
