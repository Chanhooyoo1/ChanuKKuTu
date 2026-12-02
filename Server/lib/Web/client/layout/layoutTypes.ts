export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export type LayoutSchemaVersion = 1 | 2;
export type SceneId = 'lobby' | 'room' | 'game';

export type BuiltinPanelId =
	| 'userList'
	| 'roomList'
	| 'shop'
	| 'roomWaiting'
	| 'gameStage'
	| 'me'
	| 'chat';

export type CustomPanelId = `board:${string}`;
export type PanelInstanceId = BuiltinPanelId | CustomPanelId;

export type BlockId = `blk_${string}`;

export type MeWidgetTypeId =
	| 'me:avatar'
	| 'me:level-exp'
	| 'me:okg-gauge'
	| 'me:record-summary';

export type BoardWidgetTypeId =
	| 'widget:mini-dict'
	| 'widget:wordbook-memo'
	| 'widget:ping-monitor'
	| 'widget:session-tracker'
	| 'widget:quick-macro'
	| 'widget:timer'
	| 'widget:system-log';

export type GutterPreset = 'compact' | 'normal' | 'wide';

export type WidgetTypeId = MeWidgetTypeId | BoardWidgetTypeId;

export type WidgetHostKind = 'me-panel' | 'custom-board';
export type WidgetSingletonScope = 'none' | 'per-panel' | 'workspace';

export type SplitDirection = 'row' | 'col';

export interface SplitNode {
	id: string;
	type: 'split';
	direction: SplitDirection;
	sizes: number[];
	children: LayoutNode[];
}

export interface LeafNode {
	id: string;
	type: 'leaf';
	tabs: PanelInstanceId[];
	activeTab: PanelInstanceId;
	locked?: boolean;
}

export type LayoutNode = SplitNode | LeafNode;

export interface CollapsedPanelMeta {
	previousLeafId: string;
	previousRatio: number;
}

export interface SceneLayoutState {
	root: LayoutNode;
	collapsedPanels: Partial<Record<PanelInstanceId, CollapsedPanelMeta>>;
}

export interface BlockEntity {
	id: BlockId;
	widgetType: WidgetTypeId;
	collapsed: boolean;
	heightMode: 'auto' | 'fill';
	state: JsonObject;
}

export interface MonolithicInnerLayout {
	mode: 'monolithic';
}

export interface BlockColumn {
	id: string;
	title?: string;
	minWidthPx?: number;
	blockIds: BlockId[];
}

export interface BlockRow {
	id: string;
	ratios: number[];
	columns: BlockColumn[];
}

export interface FlowBoardInnerLayout {
	mode: 'flow-board';
	variant: 'notion-stack' | 'trello-columns';
	gapPx: number;
	rows: BlockRow[];
}

export interface GridBlockPlacement {
	blockId: BlockId;
	colStart: number;
	colSpan: number;
	rowStart: number;
	rowSpan: number;
}

export interface BentoGridInnerLayout {
	mode: 'bento-grid';
	columns: number;
	rowUnitPx: number;
	gapPx: number;
	placements: GridBlockPlacement[];
}

export type PanelInnerLayout =
	| MonolithicInnerLayout
	| FlowBoardInnerLayout
	| BentoGridInnerLayout;

export interface CustomPanelMeta {
	id: CustomPanelId;
	title: string;
	iconClass: string;
	allowedScenes: SceneId[];
	createdAt: number;
}

export interface LayoutWorkspaceV1 {
	scenes: Record<SceneId, SceneLayoutState>;
}

export interface LayoutWorkspaceV2 {
	scenes: Record<SceneId, SceneLayoutState>;
	blocksById: Record<BlockId, BlockEntity>;
	panelInnerLayouts: Partial<Record<PanelInstanceId, PanelInnerLayout>>;
	customPanels: Record<CustomPanelId, CustomPanelMeta>;
}

export interface StoredLayoutEnvelopeV1 {
	schemaVersion: 1;
	savedAt: number;
	payload: LayoutWorkspaceV1;
}

export interface StoredLayoutEnvelopeV2 {
	schemaVersion: 2;
	savedAt: number;
	payload: LayoutWorkspaceV2;
}

export type StoredLayoutEnvelope = StoredLayoutEnvelopeV1 | StoredLayoutEnvelopeV2;

export interface MinSizeBox {
	minWidthPx: number;
	minHeightPx: number;
}

export interface PanelDescriptor {
	id: PanelInstanceId;
	kind: 'monolithic' | 'me-panel' | 'custom-board';
	titleKey: string;
	fallbackTitle: string;
	allowedScenes: readonly SceneId[];
	mandatoryInScenes: readonly SceneId[];
	closable: boolean;
	baseMinWidthPx: number;
	baseMinHeightPx: number;
	preservesLegacyStageDom: boolean;
}

export interface GlobalWidgetDescriptor {
	widgetType: WidgetTypeId;
	titleKey: string;
	fallbackTitle: string;
	compatibleHostKinds: readonly WidgetHostKind[];
	singletonScope: WidgetSingletonScope;
	minWidthPx: number;
	minHeightPx: number;
	defaultColSpan: number;
	defaultRowSpan: number;
	createDefaultState: () => JsonObject;
	sanitizeState: (raw: unknown) => JsonObject;
}

export interface IntegerRect {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface ProjectedLeafSlot {
	leafId: string;
	tabs: PanelInstanceId[];
	activeTab: PanelInstanceId;
	locked: boolean;
	rect: IntegerRect;
}

export interface ProjectedSashBar {
	sashKey: string;
	splitNodeId: string;
	gutterIndex: number;
	direction: SplitDirection;
	rect: IntegerRect;
}

export interface ProjectedPanelMountStyle {
	panelId: PanelInstanceId;
	isVisible: boolean;
	leafId: string | null;
	hasTabHeader: boolean;
	rect: IntegerRect;
	cssStyle: {
		display: 'grid' | 'block' | 'none';
		position: 'absolute';
		left: string;
		top: string;
		width: string;
		height: string;
		zIndex: string;
	};
}

export interface SceneGeometryProjection {
	scene: SceneId;
	isResponsiveFallback: boolean;
	containerWidth: number;
	containerHeight: number;
	leaves: ProjectedLeafSlot[];
	sashes: ProjectedSashBar[];
	panelStyles: Record<PanelInstanceId, ProjectedPanelMountStyle>;
}

export type DropZone5 = 'top' | 'bottom' | 'left' | 'right' | 'center';
export type BlockDragBoundaryMode = 'confined-to-panel' | 'cross-panel';
export type DragScopeAttr = 'tier1-panel' | 'tier1-sash' | 'tier2-block' | 'tier2-gutter';

export type BlockDropTarget =
	| {
			kind: 'reorder-in-col';
			targetPanelId: PanelInstanceId;
			rowId: string;
			colId: string;
			insertIndex: number;
			indicatorRect: IntegerRect;
	  }
	| {
			kind: 'split-row-col';
			targetPanelId: PanelInstanceId;
			rowId: string;
			referenceColId: string;
			side: 'left' | 'right';
			indicatorRect: IntegerRect;
	  }
	| {
			kind: 'insert-new-row';
			targetPanelId: PanelInstanceId;
			insertRowIndex: number;
			indicatorRect: IntegerRect;
	  };

export type ActivePointerSession =
	| { status: 'idle' }
	| {
			status: 'arming';
			pointerId: number;
			pointerType: string;
			scope: DragScopeAttr;
			targetId: string;
			ownerPanelId: PanelInstanceId | null;
			ownerLeafId: string | null;
			gutterIndex: number | null;
			handleElement: HTMLElement;
			startClientX: number;
			startClientY: number;
			longPressTimerId: number | null;
	  }
	| {
			status: 'active-tier1-panel';
			pointerId: number;
			panelId: PanelInstanceId;
			sourceLeafId: string;
			targetLeafId: string | null;
			zone: DropZone5 | null;
			previewRect: IntegerRect | null;
			canDrop: boolean;
			pointerClientX: number;
			pointerClientY: number;
	  }
	| {
			status: 'active-tier1-sash';
			pointerId: number;
			splitNodeId: string;
			gutterIndex: number;
			direction: SplitDirection;
			availableTrackPx: number;
			startClientPos: number;
			initialSizes: number[];
			minRatioLeft: number;
			minRatioRight: number;
			pointerClientX: number;
			pointerClientY: number;
			currentLeftRatio: number;
			currentRightRatio: number;
			snappedPercent: number | null;
	  }
	| {
			status: 'active-tier2-block';
			pointerId: number;
			blockId: BlockId;
			sourcePanelId: PanelInstanceId;
			boundaryMode: BlockDragBoundaryMode;
			pointerClientX: number;
			pointerClientY: number;
			dropTarget: BlockDropTarget | null;
	  }
	| {
			status: 'active-tier2-gutter';
			pointerId: number;
			panelId: PanelInstanceId;
			rowId: string;
			gutterIndex: number;
			availableRowWidthPx: number;
			startClientX: number;
			initialRatios: number[];
			minRatioLeft: number;
			minRatioRight: number;
	  };
