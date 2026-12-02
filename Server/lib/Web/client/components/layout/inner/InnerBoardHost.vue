<template>
	<div
		ref="boardRootRef"
		class="kk-inner-board-host"
		:class="{
			'is-edit-mode': layoutStore.editMode,
			'is-bento': innerLayout?.mode === 'bento-grid',
		}"
	>
		<div
			v-if="layoutStore.editMode && innerLayout && innerLayout.mode !== 'monolithic'"
			class="kk-inner-toolbar"
			data-no-drag
		>
			<div class="kk-inner-mode-switch" role="group" aria-label="내부 레이아웃 모드">
				<button
					type="button"
					class="kk-inner-mode-btn"
					:class="{ 'is-active': innerLayout.mode === 'flow-board' }"
					@click="layoutStore.switchPanelInnerMode(panelId, 'flow-board')"
				>
					<i class="mgc_columns_3_line"></i>
					보드
				</button>
				<button
					type="button"
					class="kk-inner-mode-btn"
					:class="{ 'is-active': innerLayout.mode === 'bento-grid' }"
					@click="layoutStore.switchPanelInnerMode(panelId, 'bento-grid')"
				>
					<i class="mgc_grid_line"></i>
					그리드
				</button>
			</div>

			<div v-if="addableWidgets.length > 0" class="kk-inner-add-group">
				<select
					v-model="selectedWidgetToAdd"
					class="kk-inner-widget-select"
					aria-label="추가할 위젯 선택"
				>
					<option
						v-for="item in addableWidgets"
						:key="item.widgetType"
						:value="item.widgetType"
					>
						{{ item.fallbackTitle }}
					</option>
				</select>
				<button
					type="button"
					class="kk-inner-add-btn"
					@click="handleAddSelectedWidget"
				>
					<i class="mgc_add_line"></i>
					추가
				</button>
			</div>
		</div>

		<div
			class="kk-inner-scroll-area"
			data-inner-scroll-container="true"
		>
			<template v-if="flowBoardLayout">
				<div
					v-if="flowBoardLayout.rows.length === 0"
					class="kk-inner-empty-state"
				>
					<i class="mgc_layout_grid_line"></i>
					<span>배치된 위젯이 없습니다. 편집 모드에서 위젯을 추가해 보세요.</span>
				</div>

				<div
					v-for="row in flowBoardLayout.rows"
					:key="row.id"
					class="kk-flow-row"
					:class="{ 'is-stacked': isRowStacked(row) }"
					:data-inner-row-id="row.id"
					:style="getFlowRowStyle(row, flowBoardLayout.gapPx)"
				>
					<template v-for="(col, colIdx) in row.columns" :key="col.id">
						<div
							class="kk-flow-col"
							:data-inner-row-id="row.id"
							:data-inner-col-id="col.id"
							:style="getFlowColStyle(row, colIdx, isRowStacked(row))"
						>
							<div v-if="col.title" class="kk-flow-col-title">
								{{ col.title }}
							</div>

							<article
								v-for="(blockId, blockIdx) in col.blockIds"
								:key="blockId"
								class="kk-block-card"
								:class="{
									'is-collapsed': getBlockEntity(blockId)?.collapsed,
									'is-dragging': isDraggingBlock(blockId),
								}"
								:data-inner-block-id="blockId"
								:data-inner-row-id="row.id"
								:data-inner-col-id="col.id"
								:data-inner-block-index="blockIdx"
							>
								<header
									v-if="shouldShowBlockHeader(blockId)"
									class="kk-block-header"
								>
									<div
										class="kk-block-drag-handle"
										:data-drag-scope="layoutStore.editMode ? 'tier2-block' : undefined"
										:data-drag-id="blockId"
										:data-panel-id="panelId"
									>
										<i
											v-if="layoutStore.editMode"
											class="mgc_dots_vertical_line kk-block-grip"
										></i>
										<span class="kk-block-title">{{ getBlockTitle(blockId) }}</span>
									</div>

									<div class="kk-block-actions" data-no-drag>
										<button
											type="button"
											class="kk-block-icon-btn"
											:title="getBlockEntity(blockId)?.collapsed ? '펼치기' : '접기'"
											@click.stop="layoutStore.toggleBlockCollapsed(blockId)"
										>
											<i
												:class="
													getBlockEntity(blockId)?.collapsed
														? 'mgc_down_line'
														: 'mgc_up_line'
												"
											></i>
										</button>
										<button
											v-if="layoutStore.editMode && canRemoveBlock(blockId)"
											type="button"
											class="kk-block-icon-btn is-danger"
											title="위젯 제거"
											@click.stop="layoutStore.removeWidgetBlock(panelId, blockId)"
										>
											<i class="mgc_close_line"></i>
										</button>
									</div>
								</header>

								<div
									v-show="!getBlockEntity(blockId)?.collapsed"
									class="kk-block-body"
								>
									<component
										:is="resolveWidgetComponent(blockId)"
										v-if="getBlockEntity(blockId)"
										:block="getBlockEntity(blockId)!"
									/>
								</div>
							</article>
						</div>

						<div
							v-if="!isRowStacked(row) && colIdx < row.columns.length - 1"
							class="kk-flow-col-gutter"
							role="separator"
							aria-orientation="vertical"
							data-drag-scope="tier2-gutter"
							:data-drag-id="row.id"
							:data-panel-id="panelId"
							:data-gutter-index="colIdx"
							title="드래그하여 컬럼 너비 조절"
						>
							<span class="kk-flow-gutter-bar"></span>
						</div>
					</template>
				</div>
			</template>

			<template v-else-if="bentoGridLayout">
				<div
					v-if="bentoGridLayout.placements.length === 0"
					class="kk-inner-empty-state"
				>
					<i class="mgc_grid_line"></i>
					<span>그리드에 배치된 위젯이 없습니다.</span>
				</div>

				<div
					v-else
					ref="bentoGridRef"
					class="kk-bento-grid"
					:style="{
						gridTemplateColumns: `repeat(${bentoGridLayout.columns}, minmax(0, 1fr))`,
						gridAutoRows: `${bentoGridLayout.rowUnitPx}px`,
						gap: `${bentoGridLayout.gapPx}px`,
					}"
				>
					<article
						v-for="item in bentoGridLayout.placements"
						:key="item.blockId"
						class="kk-block-card is-bento-card"
						:class="{
							'is-collapsed': getBlockEntity(item.blockId)?.collapsed,
							'is-resizing': resizingBentoBlockId === item.blockId,
						}"
						:style="{
							gridColumn: `span ${item.colSpan}`,
							gridRow: `span ${item.rowSpan}`,
						}"
					>
						<header
							v-if="shouldShowBlockHeader(item.blockId)"
							class="kk-block-header"
						>
							<div class="kk-block-drag-handle">
								<span class="kk-block-title">{{ getBlockTitle(item.blockId) }}</span>
							</div>

							<div class="kk-block-actions" data-no-drag>
								<button
									v-if="layoutStore.editMode"
									type="button"
									class="kk-bento-width-btn"
									:title="item.colSpan >= bentoGridLayout.columns ? '반폭으로 축소' : '전체 폭으로 확장'"
									@click.stop="toggleBentoWidth(item.blockId, item.colSpan, item.rowSpan, bentoGridLayout.columns)"
								>
									<i
										:class="
											item.colSpan >= bentoGridLayout.columns
												? 'mgc_minimize_line'
												: 'mgc_fullscreen_line'
										"
									></i>
									<span>{{ item.colSpan >= bentoGridLayout.columns ? '반폭' : '전체' }}</span>
								</button>
								<button
									v-if="layoutStore.editMode && canRemoveBlock(item.blockId)"
									type="button"
									class="kk-block-icon-btn is-danger"
									title="위젯 제거"
									@click.stop="layoutStore.removeWidgetBlock(panelId, item.blockId)"
								>
									<i class="mgc_close_line"></i>
								</button>
							</div>
						</header>

						<div
							v-show="!getBlockEntity(item.blockId)?.collapsed"
							class="kk-block-body"
						>
							<component
								:is="resolveWidgetComponent(item.blockId)"
								v-if="getBlockEntity(item.blockId)"
								:block="getBlockEntity(item.blockId)!"
							/>
						</div>

						<div
							v-if="layoutStore.editMode"
							class="kk-bento-resize-handle"
							data-no-drag
							title="모서리를 드래그해 크기 조절"
							@pointerdown.stop="
								startBentoResize(
									$event,
									item.blockId,
									item.colSpan,
									item.rowSpan,
									bentoGridLayout.columns,
									bentoGridLayout.rowUnitPx,
									bentoGridLayout.gapPx
								)
							"
						></div>
					</article>
				</div>
			</template>
		</div>

		<div
			v-if="activeDropIndicatorStyle"
			class="kk-block-drop-indicator"
			:style="activeDropIndicatorStyle"
			aria-hidden="true"
		></div>
	</div>
</template>

<script setup lang="ts">
import {
	computed,
	onMounted,
	onUnmounted,
	reactive,
	ref,
	watch,
	type Component,
} from 'vue';
import { useLayoutStore } from '../../../stores/layoutStore';
import type {
	BentoGridInnerLayout,
	BlockEntity,
	BlockId,
	BlockRow,
	FlowBoardInnerLayout,
	GlobalWidgetDescriptor,
	PanelInnerLayout,
	PanelInstanceId,
	WidgetTypeId,
} from '../../../layout/layoutTypes';
import {
	GLOBAL_WIDGET_REGISTRY,
	ME_REQUIRED_WIDGET_TYPES,
	resolvePanelDescriptor,
} from '../../../layout/registries';
import { computeFlowBoardWrapState } from '../../../layout/layoutEngine';
import MeAvatarWidget from '../widgets/MeAvatarWidget.vue';
import MeLevelExpWidget from '../widgets/MeLevelExpWidget.vue';
import MeOkgGaugeWidget from '../widgets/MeOkgGaugeWidget.vue';
import MeRecordSummaryWidget from '../widgets/MeRecordSummaryWidget.vue';
import MiniDictWidget from '../widgets/MiniDictWidget.vue';
import WordbookMemoWidget from '../widgets/WordbookMemoWidget.vue';
import PingMonitorWidget from '../widgets/PingMonitorWidget.vue';
import SessionTrackerWidget from '../widgets/SessionTrackerWidget.vue';
import QuickMacroWidget from '../widgets/QuickMacroWidget.vue';
import TimerWidget from '../widgets/TimerWidget.vue';
import SystemLogWidget from '../widgets/SystemLogWidget.vue';

const props = defineProps<{
	panelId: PanelInstanceId;
}>();

const layoutStore = useLayoutStore();
const boardRootRef = ref<HTMLElement | null>(null);
const bentoGridRef = ref<HTMLElement | null>(null);
const boardWidthPx = ref<number>(0);
const stackedByRowId = reactive<Record<string, boolean>>({});
const selectedWidgetToAdd = ref<WidgetTypeId>('widget:mini-dict');
const resizingBentoBlockId = ref<BlockId | null>(null);

let boardResizeObserver: ResizeObserver | null = null;
let boardMeasureRafId: number | null = null;
let bentoResizeAbort: AbortController | null = null;

const WIDGET_COMPONENT_MAP: Record<WidgetTypeId, Component> = {
	'me:avatar': MeAvatarWidget,
	'me:level-exp': MeLevelExpWidget,
	'me:okg-gauge': MeOkgGaugeWidget,
	'me:record-summary': MeRecordSummaryWidget,
	'widget:mini-dict': MiniDictWidget,
	'widget:wordbook-memo': WordbookMemoWidget,
	'widget:ping-monitor': PingMonitorWidget,
	'widget:session-tracker': SessionTrackerWidget,
	'widget:quick-macro': QuickMacroWidget,
	'widget:timer': TimerWidget,
	'widget:system-log': SystemLogWidget,
};

const innerLayout = computed<PanelInnerLayout | null>(
	() => layoutStore.workspace.panelInnerLayouts[props.panelId] ?? null
);

const flowBoardLayout = computed<FlowBoardInnerLayout | null>(() =>
	innerLayout.value && innerLayout.value.mode === 'flow-board' ? innerLayout.value : null
);

const bentoGridLayout = computed<BentoGridInnerLayout | null>(() =>
	innerLayout.value && innerLayout.value.mode === 'bento-grid' ? innerLayout.value : null
);

const panelDescriptor = computed(() =>
	resolvePanelDescriptor(props.panelId, layoutStore.workspace.customPanels)
);

const addableWidgets = computed<GlobalWidgetDescriptor[]>(() => {
	const desc = panelDescriptor.value;
	if (!desc || desc.kind === 'monolithic') return [];

	const currentInner = innerLayout.value;
	const panelWidgetTypes = new Set<WidgetTypeId>();
	if (currentInner && currentInner.mode === 'flow-board') {
		for (const row of currentInner.rows) {
			for (const col of row.columns) {
				for (const bId of col.blockIds) {
					const b = layoutStore.workspace.blocksById[bId];
					if (b) panelWidgetTypes.add(b.widgetType);
				}
			}
		}
	} else if (currentInner && currentInner.mode === 'bento-grid') {
		for (const p of currentInner.placements) {
			const b = layoutStore.workspace.blocksById[p.blockId];
			if (b) panelWidgetTypes.add(b.widgetType);
		}
	}

	const workspaceWidgetTypes = new Set<WidgetTypeId>();
	for (const entity of Object.values(layoutStore.workspace.blocksById)) {
		workspaceWidgetTypes.add(entity.widgetType);
	}

	return (Object.values(GLOBAL_WIDGET_REGISTRY) as GlobalWidgetDescriptor[]).filter((w) => {
		if (!w.compatibleHostKinds.includes(desc.kind as 'me-panel' | 'custom-board')) {
			return false;
		}
		if (w.singletonScope === 'workspace' && workspaceWidgetTypes.has(w.widgetType)) {
			return false;
		}
		if (w.singletonScope === 'per-panel' && panelWidgetTypes.has(w.widgetType)) {
			return false;
		}
		return true;
	});
});

watch(
	addableWidgets,
	(list) => {
		if (list.length > 0 && !list.some((w) => w.widgetType === selectedWidgetToAdd.value)) {
			selectedWidgetToAdd.value = list[0].widgetType;
		}
	},
	{ immediate: true }
);

function syncRowWrapStates(): void {
	const layout = innerLayout.value;
	if (!layout || layout.mode !== 'flow-board' || boardWidthPx.value <= 0) return;

	const activeRowIds = new Set<string>();
	for (const row of layout.rows) {
		activeRowIds.add(row.id);
		const prev = Boolean(stackedByRowId[row.id]);
		const next = computeFlowBoardWrapState(
			row,
			layout.gapPx,
			layoutStore.workspace.blocksById,
			boardWidthPx.value,
			prev
		);
		if (next !== prev) {
			stackedByRowId[row.id] = next;
		}
	}

	for (const existingRowId of Object.keys(stackedByRowId)) {
		if (!activeRowIds.has(existingRowId)) {
			delete stackedByRowId[existingRowId];
		}
	}
}

watch([innerLayout, boardWidthPx], () => {
	syncRowWrapStates();
});

function isRowStacked(row: BlockRow): boolean {
	if (row.columns.length <= 1) return false;
	return Boolean(stackedByRowId[row.id]);
}

function getFlowRowStyle(row: BlockRow, gapPx: number): Record<string, string> {
	if (isRowStacked(row)) {
		return {
			gap: `${gapPx}px`,
		};
	}
	return {
		gap: `${Math.max(2, gapPx - 4)}px`,
	};
}

function getFlowColStyle(
	row: BlockRow,
	colIdx: number,
	stacked: boolean
): Record<string, string> {
	if (stacked) {
		return { flex: '1 1 100%', minWidth: '0' };
	}
	const ratio = row.ratios[colIdx] ?? 1 / Math.max(1, row.columns.length);
	return {
		flex: `${Math.max(0.05, ratio)} 1 0%`,
		minWidth: '0',
	};
}

function getBlockEntity(blockId: BlockId): BlockEntity | null {
	return layoutStore.workspace.blocksById[blockId] ?? null;
}

function resolveWidgetComponent(blockId: BlockId): Component | null {
	const entity = getBlockEntity(blockId);
	if (!entity) return null;
	return WIDGET_COMPONENT_MAP[entity.widgetType] ?? null;
}

function getBlockTitle(blockId: BlockId): string {
	const entity = getBlockEntity(blockId);
	if (!entity) return '';
	const desc = GLOBAL_WIDGET_REGISTRY[entity.widgetType];
	return desc ? desc.fallbackTitle : entity.widgetType;
}

function shouldShowBlockHeader(blockId: BlockId): boolean {
	if (layoutStore.editMode) return true;
	const entity = getBlockEntity(blockId);
	if (!entity) return false;
	if (entity.collapsed) return true;
	return !entity.widgetType.startsWith('me:');
}

function canRemoveBlock(blockId: BlockId): boolean {
	const entity = getBlockEntity(blockId);
	if (!entity) return false;
	if (
		props.panelId === 'me' &&
		(ME_REQUIRED_WIDGET_TYPES as readonly WidgetTypeId[]).includes(entity.widgetType)
	) {
		return false;
	}
	return true;
}

function isDraggingBlock(blockId: BlockId): boolean {
	const session = layoutStore.activeSession;
	return session.status === 'active-tier2-block' && session.blockId === blockId;
}

function handleAddSelectedWidget(): void {
	if (!selectedWidgetToAdd.value) return;
	layoutStore.addWidgetBlock(props.panelId, selectedWidgetToAdd.value);
}

function toggleBentoWidth(
	blockId: BlockId,
	currentColSpan: number,
	currentRowSpan: number,
	totalColumns: number
): void {
	const half = Math.max(3, Math.floor(totalColumns / 2));
	const nextColSpan = currentColSpan >= totalColumns ? half : totalColumns;
	layoutStore.setBentoBlockSpan(props.panelId, blockId, nextColSpan, currentRowSpan);
}

function cleanupBentoResize(): void {
	if (bentoResizeAbort) {
		bentoResizeAbort.abort();
		bentoResizeAbort = null;
	}
	resizingBentoBlockId.value = null;
}

function startBentoResize(
	e: PointerEvent,
	blockId: BlockId,
	initialColSpan: number,
	initialRowSpan: number,
	totalColumns: number,
	rowUnitPx: number,
	gapPx: number
): void {
	if (e.pointerType === 'mouse' && e.button !== 0) return;
	const gridEl = bentoGridRef.value;
	if (!gridEl) return;

	cleanupBentoResize();
	const abort = new AbortController();
	bentoResizeAbort = abort;
	resizingBentoBlockId.value = blockId;

	const startX = e.clientX;
	const startY = e.clientY;
	const colUnitPx = Math.max(16, (gridEl.clientWidth - (totalColumns - 1) * gapPx) / totalColumns);
	const rowStepPx = Math.max(16, rowUnitPx + gapPx);
	let lastColSpan = initialColSpan;
	let lastRowSpan = initialRowSpan;

	const targetEl = e.currentTarget as HTMLElement | null;
	try {
		targetEl?.setPointerCapture(e.pointerId);
	} catch {}

	const onMove = (ev: PointerEvent): void => {
		if (ev.pointerId !== e.pointerId) return;
		const deltaCols = Math.round((ev.clientX - startX) / (colUnitPx + gapPx));
		const deltaRows = Math.round((ev.clientY - startY) / rowStepPx);
		const nextCol = Math.max(3, Math.min(totalColumns, initialColSpan + deltaCols));
		const nextRow = Math.max(2, Math.min(10, initialRowSpan + deltaRows));
		if (nextCol !== lastColSpan || nextRow !== lastRowSpan) {
			lastColSpan = nextCol;
			lastRowSpan = nextRow;
			layoutStore.setBentoBlockSpan(props.panelId, blockId, nextCol, nextRow);
		}
	};

	const onEnd = (ev: PointerEvent): void => {
		if (ev.pointerId !== e.pointerId) return;
		try {
			if (targetEl && targetEl.hasPointerCapture(e.pointerId)) {
				targetEl.releasePointerCapture(e.pointerId);
			}
		} catch {}
		cleanupBentoResize();
	};

	window.addEventListener('pointermove', onMove, { signal: abort.signal });
	window.addEventListener('pointerup', onEnd, { signal: abort.signal });
	window.addEventListener('pointercancel', onEnd, { signal: abort.signal });
	window.addEventListener('blur', cleanupBentoResize, { signal: abort.signal });
}

const activeDropIndicatorStyle = computed<Record<string, string> | null>(() => {
	const session = layoutStore.activeSession;
	if (
		session.status !== 'active-tier2-block' ||
		!session.dropTarget ||
		session.dropTarget.targetPanelId !== props.panelId
	) {
		return null;
	}
	const r = session.dropTarget.indicatorRect;
	return {
		left: `${r.x}px`,
		top: `${r.y}px`,
		width: `${r.width}px`,
		height: `${r.height}px`,
	};
});

function scheduleBoardMeasure(): void {
	if (boardMeasureRafId !== null) return;
	boardMeasureRafId = window.requestAnimationFrame(() => {
		boardMeasureRafId = null;
		const el = boardRootRef.value;
		if (!el || !el.isConnected) return;
		const nextW = Math.round(el.clientWidth);
		if (nextW > 0 && nextW !== boardWidthPx.value) {
			boardWidthPx.value = nextW;
		}
	});
}

onMounted(() => {
	const el = boardRootRef.value;
	if (!el) return;
	boardWidthPx.value = Math.round(el.clientWidth);
	syncRowWrapStates();

	if (typeof ResizeObserver !== 'undefined') {
		boardResizeObserver = new ResizeObserver(() => {
			scheduleBoardMeasure();
		});
		boardResizeObserver.observe(el);
	}
});

onUnmounted(() => {
	cleanupBentoResize();
	if (boardMeasureRafId !== null) {
		window.cancelAnimationFrame(boardMeasureRafId);
		boardMeasureRafId = null;
	}
	if (boardResizeObserver) {
		boardResizeObserver.disconnect();
		boardResizeObserver = null;
	}
});
</script>
