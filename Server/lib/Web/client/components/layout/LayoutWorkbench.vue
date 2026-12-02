<template>
	<div class="kk-layout-workbench-shell">
		<div
			v-if="layoutStore.editMode || layoutStore.projection.isResponsiveFallback || layoutStore.maximizedPanelId"
			class="kk-workbench-pro-bar"
			data-no-drag
		>
			<div v-if="layoutStore.editMode" class="kk-pro-menubar" role="menubar">
				<!-- [파일] 메뉴 -->
				<div class="kk-pro-menu-wrap">
					<button
						type="button"
						class="kk-pro-menu-trigger"
						:class="{ 'is-open': openMenu === 'file' }"
						@click.stop="toggleProMenu('file')"
					>
						파일
					</button>
					<div v-if="openMenu === 'file'" class="kk-pro-dropdown" @click.stop>
						<button
							type="button"
							class="kk-pro-dd-item"
							@click="handleExportJson"
						>
							<i class="mgc_download_2_line"></i>
							<span>레이아웃 JSON 내보내기 (.json)</span>
						</button>
						<button
							type="button"
							class="kk-pro-dd-item"
							@click="triggerImportFile"
						>
							<i class="mgc_upload_2_line"></i>
							<span>레이아웃 JSON 불러오기 (.json)</span>
						</button>
						<div class="kk-pro-dd-sep"></div>
						<div class="kk-pro-dd-section-title">프리셋 관리</div>
						<form class="kk-pro-preset-form" @submit.prevent="handleSavePreset">
							<input
								v-model="newPresetName"
								type="text"
								maxlength="40"
								class="kk-pro-preset-input"
								placeholder="새 프리셋 이름"
							/>
							<button type="submit" class="kk-pro-preset-save-btn">저장</button>
						</form>
						<div v-if="presetList.length > 0" class="kk-pro-preset-list">
							<div
								v-for="preset in presetList"
								:key="preset.id"
								class="kk-pro-preset-row"
							>
								<button
									type="button"
									class="kk-pro-dd-item is-compact"
									@click="handleLoadPreset(preset.id)"
								>
									<i class="mgc_bookmark_line"></i>
									<span>{{ preset.name }}</span>
								</button>
								<button
									type="button"
									class="kk-pro-preset-del"
									title="프리셋 삭제"
									@click="layoutStore.deletePreset(preset.id)"
								>
									<i class="mgc_delete_2_line"></i>
								</button>
							</div>
						</div>
						<div class="kk-pro-dd-sep"></div>
						<button
							type="button"
							class="kk-pro-dd-item"
							@click="handleResetCurrentScene"
						>
							<i class="mgc_refresh_2_line"></i>
							<span>현재 화면 기본값 초기화</span>
						</button>
						<button
							type="button"
							class="kk-pro-dd-item is-danger"
							@click="handleResetAll"
						>
							<i class="mgc_delete_back_line"></i>
							<span>전체 레이아웃 초기화</span>
						</button>
					</div>
				</div>

				<!-- [편집] 메뉴 -->
				<div class="kk-pro-menu-wrap">
					<button
						type="button"
						class="kk-pro-menu-trigger"
						:class="{ 'is-open': openMenu === 'edit' }"
						@click.stop="toggleProMenu('edit')"
					>
						편집
					</button>
					<div v-if="openMenu === 'edit'" class="kk-pro-dropdown" @click.stop>
						<button
							type="button"
							class="kk-pro-dd-item"
							:disabled="layoutStore.undoCount === 0"
							@click="handleUndo"
						>
							<i class="mgc_back_2_line"></i>
							<span>실행 취소</span>
							<kbd class="kk-pro-kbd">Ctrl+Z</kbd>
							<span class="kk-pro-count-badge">{{ layoutStore.undoCount }}</span>
						</button>
						<button
							type="button"
							class="kk-pro-dd-item"
							:disabled="layoutStore.redoCount === 0"
							@click="handleRedo"
						>
							<i class="mgc_forward_2_line"></i>
							<span>다시 실행</span>
							<kbd class="kk-pro-kbd">Ctrl+Y</kbd>
							<span class="kk-pro-count-badge">{{ layoutStore.redoCount }}</span>
						</button>
						<div class="kk-pro-dd-sep"></div>
						<button
							type="button"
							class="kk-pro-dd-item"
							@click="handleEqualizeSplits"
						>
							<i class="mgc_align_justify_line"></i>
							<span>모든 분할 1:1 균등 분배</span>
						</button>
						<button
							type="button"
							class="kk-pro-dd-item"
							@click="handleAddCustomBoard"
						>
							<i class="mgc_add_circle_line"></i>
							<span>새 커스텀 위젯 보드 추가</span>
						</button>
					</div>
				</div>

				<!-- [보기] 메뉴 -->
				<div class="kk-pro-menu-wrap">
					<button
						type="button"
						class="kk-pro-menu-trigger"
						:class="{ 'is-open': openMenu === 'view' }"
						@click.stop="toggleProMenu('view')"
					>
						보기
					</button>
					<div v-if="openMenu === 'view'" class="kk-pro-dropdown" @click.stop>
						<label class="kk-pro-dd-check">
							<input
								type="checkbox"
								:checked="layoutStore.showGridGuide"
								@change="layoutStore.toggleGridGuide()"
							/>
							<span>편집 배경 격자(Grid Guide) 표시</span>
						</label>
						<div class="kk-pro-dd-sep"></div>
						<div class="kk-pro-dd-section-title">패널 여백 (Gutter)</div>
						<div class="kk-pro-gutter-group">
							<button
								v-for="opt in gutterOptions"
								:key="opt.value"
								type="button"
								class="kk-pro-gutter-btn"
								:class="{ 'is-active': layoutStore.gutterPreset === opt.value }"
								@click="layoutStore.setGutterPreset(opt.value)"
							>
								{{ opt.label }}
							</button>
						</div>
						<div class="kk-pro-dd-sep"></div>
						<button
							type="button"
							class="kk-pro-dd-item"
							@click="handleToggleLockAll"
						>
							<i
								:class="
									layoutStore.allPanelsLocked ? 'mgc_unlock_line' : 'mgc_lock_line'
								"
							></i>
							<span>{{ layoutStore.allPanelsLocked ? '모든 패널 잠금 해제' : '모든 패널 일괄 잠금' }}</span>
						</button>
					</div>
				</div>

				<!-- [창] 패널 매니저 메뉴 -->
				<div class="kk-pro-menu-wrap">
					<button
						type="button"
						class="kk-pro-menu-trigger"
						:class="{ 'is-open': openMenu === 'window' }"
						@click.stop="toggleProMenu('window')"
					>
						창
					</button>
					<div v-if="openMenu === 'window'" class="kk-pro-dropdown" @click.stop>
						<div class="kk-pro-dd-section-title">현재 화면 패널 표시</div>
						<label
							v-for="item in scenePanelManagerItems"
							:key="item.panelId"
							class="kk-pro-dd-check"
							:class="{ 'is-mandatory': item.mandatory }"
						>
							<input
								type="checkbox"
								:checked="item.visible"
								:disabled="item.mandatory"
								@change="handleToggleManagedPanel(item.panelId)"
							/>
							<span>{{ item.title }}</span>
							<span v-if="item.mandatory" class="kk-pro-mandatory-tag">필수</span>
						</label>
					</div>
				</div>
			</div>

			<div class="kk-pro-bar-center">
				<span
					v-if="layoutStore.projection.isResponsiveFallback"
					class="kk-status-badge is-fallback"
				>
					<i class="mgc_cellphone_line"></i>
					좁은 화면 자동 배치 · 데스크톱 레이아웃 보존됨
				</span>
				<span
					v-if="layoutStore.maximizedPanelId"
					class="kk-status-badge is-zen"
				>
					<i class="mgc_fullscreen_2_line"></i>
					집중 모드 (Zen): {{ resolvePanelTitle(layoutStore.maximizedPanelId) }}
				</span>
				<span v-if="importToast" class="kk-status-badge is-toast">
					{{ importToast }}
				</span>
			</div>

			<div class="kk-pro-bar-right">
				<button
					v-if="layoutStore.maximizedPanelId"
					type="button"
					class="kk-wb-btn"
					@click="layoutStore.toggleMaximizePanel(layoutStore.maximizedPanelId)"
				>
					<i class="mgc_fullscreen_exit_2_line"></i>
					최대화 해제
				</button>

				<template v-if="layoutStore.editMode">
					<button
						type="button"
						class="kk-wb-btn is-icon-badge"
						:disabled="layoutStore.undoCount === 0"
						title="실행 취소 (Ctrl+Z)"
						@click="layoutStore.undoLayout()"
					>
						<i class="mgc_back_2_line"></i>
						<span class="kk-pro-count-badge">{{ layoutStore.undoCount }}</span>
					</button>
					<button
						type="button"
						class="kk-wb-btn is-icon-badge"
						:disabled="layoutStore.redoCount === 0"
						title="다시 실행 (Ctrl+Y / Ctrl+Shift+Z)"
						@click="layoutStore.redoLayout()"
					>
						<i class="mgc_forward_2_line"></i>
						<span class="kk-pro-count-badge">{{ layoutStore.redoCount }}</span>
					</button>
					<button
						type="button"
						class="kk-wb-btn"
						title="새 커스텀 위젯 보드 추가"
						@click="handleAddCustomBoard"
					>
						<i class="mgc_add_circle_line"></i>
						위젯 보드 추가
					</button>
					<button
						type="button"
						class="kk-wb-btn"
						title="현재 화면 기본값으로 초기화"
						@click="handleResetCurrentScene"
					>
						<i class="mgc_refresh_2_line"></i>
						기본값 초기화
					</button>
					<button
						type="button"
						class="kk-wb-btn is-primary"
						@click="layoutStore.toggleEditMode(false)"
					>
						<i class="mgc_check_line"></i>
						편집 완료
					</button>
				</template>
			</div>

			<input
				ref="fileInputRef"
				type="file"
				accept="application/json,.json"
				style="display: none;"
				@change="handleImportFileSelected"
			/>
		</div>

		<div
			ref="workbenchRootRef"
			class="kk-layout-workbench"
			:class="{
				'is-edit-mode': layoutStore.editMode,
				'is-grid-guide': layoutStore.editMode && layoutStore.showGridGuide,
				'is-responsive-fallback': layoutStore.projection.isResponsiveFallback,
			}"
		>
			<div class="kk-panel-host">
				<section
					v-for="panelId in mountedPanelIds"
					:key="'panel:' + panelId"
					class="kk-panel-slot"
					:class="{
						'has-chrome': shouldRenderPanelChrome(panelId),
						'is-locked': isPanelLocked(panelId),
						'is-dragging-source': isDraggingPanel(panelId),
					}"
					:data-panel-slot-id="panelId"
					:style="getPanelCssStyle(panelId)"
				>
					<header
						v-if="shouldRenderPanelChrome(panelId)"
						class="kk-panel-chrome"
						:data-drag-scope="canDragPanel(panelId) ? 'tier1-panel' : undefined"
						:data-drag-id="panelId"
						:data-panel-id="panelId"
						:data-leaf-id="getPanelLeafId(panelId) ?? undefined"
					>
						<div class="kk-panel-tabs" role="tablist">
							<div
								v-for="tabId in getPanelLeafTabs(panelId)"
								:key="tabId"
								role="tab"
								tabindex="0"
								:aria-selected="tabId === panelId"
								class="kk-panel-tab"
								:class="{ 'is-active': tabId === panelId }"
								:data-drag-scope="canDragPanel(tabId) ? 'tier1-panel' : undefined"
								:data-drag-id="tabId"
								:data-panel-id="tabId"
								:data-leaf-id="getPanelLeafId(panelId) ?? undefined"
								@click.stop="handleTabSelect(panelId, tabId)"
								@keydown.enter.prevent="handleTabSelect(panelId, tabId)"
								@keydown.space.prevent="handleTabSelect(panelId, tabId)"
							>
								<i
									v-if="layoutStore.editMode && !isPanelLocked(panelId)"
									class="mgc_dots_vertical_line kk-drag-grip-icon"
								></i>
								<i
									v-else-if="isPanelLocked(panelId)"
									class="mgc_lock_line kk-drag-grip-icon is-locked-icon"
								></i>
								<span>{{ resolvePanelTitle(tabId) }}</span>
							</div>
						</div>

						<div class="kk-panel-chrome-actions" data-no-drag>
							<template v-if="layoutStore.editMode">
								<button
									type="button"
									class="kk-chrome-icon-btn"
									:disabled="isPanelLocked(panelId)"
									title="가로 분할 (오른쪽에 새 보드 추가)"
									@click.stop="handleQuickSplit(panelId, 'row')"
								>
									<i class="mgc_layout_right_line"></i>
								</button>
								<button
									type="button"
									class="kk-chrome-icon-btn"
									:disabled="isPanelLocked(panelId)"
									title="세로 분할 (아래쪽에 새 보드 추가)"
									@click.stop="handleQuickSplit(panelId, 'col')"
								>
									<i class="mgc_layout_bottom_line"></i>
								</button>
								<button
									type="button"
									class="kk-chrome-icon-btn"
									:class="{ 'is-active-lock': isPanelLocked(panelId) }"
									:title="isPanelLocked(panelId) ? '패널 잠금 해제' : '패널 잠금 (드래그·닫기 차단)'"
									@click.stop="handleTogglePanelLock(panelId)"
								>
									<i
										:class="
											isPanelLocked(panelId) ? 'mgc_lock_line' : 'mgc_unlock_line'
										"
									></i>
								</button>
							</template>
							<button
								type="button"
								class="kk-chrome-icon-btn"
								:class="{ 'is-active-zen': layoutStore.maximizedPanelId === panelId }"
								:title="
									layoutStore.maximizedPanelId === panelId
										? '최대화 해제'
										: '패널 최대화 (Zen Mode)'
								"
								@click.stop="layoutStore.toggleMaximizePanel(panelId)"
							>
								<i
									:class="
										layoutStore.maximizedPanelId === panelId
											? 'mgc_fullscreen_exit_2_line'
											: 'mgc_fullscreen_2_line'
									"
								></i>
							</button>
							<button
								v-if="
									layoutStore.editMode &&
									!isPanelLocked(panelId) &&
									canCloseOrCollapsePanel(panelId)
								"
								type="button"
								class="kk-chrome-icon-btn is-danger"
								:title="isCustomPanelId(panelId) ? '커스텀 보드 삭제' : '패널 숨기기'"
								@click.stop="handleClosePanel(panelId)"
							>
								<i class="mgc_close_line"></i>
							</button>
						</div>
					</header>

					<div
						class="kk-panel-content-viewport"
						:data-panel-scroll-host="panelId"
					>
						<slot
							v-if="isCustomPanelId(panelId)"
							name="custom-board"
							:panel-id="panelId"
							:rect="getPanelRect(panelId)"
							:visible="isPanelVisible(panelId)"
						/>
						<slot
							v-else
							:name="'panel-' + panelId"
							:panel-id="panelId"
							:rect="getPanelRect(panelId)"
							:visible="isPanelVisible(panelId)"
						/>
					</div>
				</section>
			</div>

			<LayoutSashLayer />
			<DropPreviewOverlay />
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useLayoutStore, type SavedLayoutPreset } from '../../stores/layoutStore';
import { useI18n } from '../../composables/useI18n';
import type {
	BlockDragBoundaryMode,
	BlockDropTarget,
	BlockId,
	CustomPanelId,
	DropZone5,
	GutterPreset,
	IntegerRect,
	LayoutNode,
	PanelInstanceId,
	ProjectedLeafSlot,
	ProjectedPanelMountStyle,
	SplitDirection,
	SplitNode,
} from '../../layout/layoutTypes';
import {
	BUILTIN_PANEL_IDS,
	GLOBAL_WIDGET_REGISTRY,
	isCustomPanelId,
	resolvePanelDescriptor,
} from '../../layout/registries';
import { computeNodeMinSize } from '../../layout/layoutEngine';
import {
	LayoutPointerCoordinator,
	type InnerGutterMeasurementSnapshot,
	type SashMeasurementSnapshot,
} from '../../layout/pointerCoordinator';
import LayoutSashLayer from './LayoutSashLayer.vue';
import DropPreviewOverlay from './DropPreviewOverlay.vue';

type ProMenuKey = 'file' | 'edit' | 'view' | 'window' | null;

const layoutStore = useLayoutStore();
const { t } = useI18n();

const workbenchRootRef = ref<HTMLElement | null>(null);
const fileInputRef = ref<HTMLInputElement | null>(null);
const openMenu = ref<ProMenuKey>(null);
const newPresetName = ref<string>('');
const importToast = ref<string>('');

const gutterOptions: readonly { value: GutterPreset; label: string }[] = [
	{ value: 'compact', label: '좁게' },
	{ value: 'normal', label: '보통' },
	{ value: 'wide', label: '넓게' },
];

let resizeObserver: ResizeObserver | null = null;
let resizeRafId: number | null = null;
let toastTimerId: number | null = null;
let coordinator: LayoutPointerCoordinator | null = null;

const mountedPanelIds = computed<PanelInstanceId[]>(() => {
	const customIds = (
		Object.keys(layoutStore.workspace.customPanels) as CustomPanelId[]
	).sort((a, b) => {
		const ca = layoutStore.workspace.customPanels[a]?.createdAt ?? 0;
		const cb = layoutStore.workspace.customPanels[b]?.createdAt ?? 0;
		return ca - cb;
	});
	return [...BUILTIN_PANEL_IDS, ...customIds];
});

const presetList = computed<SavedLayoutPreset[]>(() =>
	Object.values(layoutStore.customPresets).sort((a, b) => b.savedAt - a.savedAt)
);

const leafByIdMap = computed<Map<string, ProjectedLeafSlot>>(() => {
	const map = new Map<string, ProjectedLeafSlot>();
	for (const leaf of layoutStore.projection.leaves) {
		map.set(leaf.leafId, leaf);
	}
	return map;
});

const scenePanelManagerItems = computed<
	Array<{
		panelId: PanelInstanceId;
		title: string;
		visible: boolean;
		mandatory: boolean;
	}>
>(() => {
	const scene = layoutStore.currentScene;
	const collapsedMap = layoutStore.workspace.scenes[scene].collapsedPanels;
	const items: Array<{
		panelId: PanelInstanceId;
		title: string;
		visible: boolean;
		mandatory: boolean;
	}> = [];

	for (const panelId of mountedPanelIds.value) {
		const desc = resolvePanelDescriptor(panelId, layoutStore.workspace.customPanels);
		if (!desc || !desc.allowedScenes.includes(scene)) continue;
		items.push({
			panelId,
			title: resolvePanelTitle(panelId),
			visible: !collapsedMap[panelId],
			mandatory: desc.mandatoryInScenes.includes(scene),
		});
	}
	return items;
});

function showToast(msg: string): void {
	importToast.value = msg;
	if (toastTimerId !== null) {
		window.clearTimeout(toastTimerId);
	}
	toastTimerId = window.setTimeout(() => {
		toastTimerId = null;
		importToast.value = '';
	}, 2600);
}

function toggleProMenu(key: Exclude<ProMenuKey, null>): void {
	openMenu.value = openMenu.value === key ? null : key;
}

function getPanelMountMeta(panelId: PanelInstanceId): ProjectedPanelMountStyle | null {
	return layoutStore.projection.panelStyles[panelId] ?? null;
}

function getPanelCssStyle(panelId: PanelInstanceId): ProjectedPanelMountStyle['cssStyle'] {
	const meta = getPanelMountMeta(panelId);
	if (meta) {
		return {
			...meta.cssStyle,
			display: meta.isVisible ? 'grid' : 'none',
		};
	}
	return {
		display: 'none',
		position: 'absolute',
		left: '0px',
		top: '0px',
		width: '0px',
		height: '0px',
		zIndex: '0',
	};
}

function getPanelRect(panelId: PanelInstanceId): IntegerRect {
	const meta = getPanelMountMeta(panelId);
	return meta ? meta.rect : { x: 0, y: 0, width: 0, height: 0 };
}

function isPanelVisible(panelId: PanelInstanceId): boolean {
	const meta = getPanelMountMeta(panelId);
	return Boolean(meta && meta.isVisible);
}

function getPanelLeafId(panelId: PanelInstanceId): string | null {
	const meta = getPanelMountMeta(panelId);
	return meta ? meta.leafId : null;
}

function getPanelLeafTabs(panelId: PanelInstanceId): PanelInstanceId[] {
	const leafId = getPanelLeafId(panelId);
	if (!leafId) return [panelId];
	const leaf = leafByIdMap.value.get(leafId);
	return leaf ? leaf.tabs : [panelId];
}

function isPanelLocked(panelId: PanelInstanceId): boolean {
	const leafId = getPanelLeafId(panelId);
	if (!leafId) return false;
	const leaf = leafByIdMap.value.get(leafId);
	return Boolean(leaf && leaf.locked);
}

function shouldRenderPanelChrome(panelId: PanelInstanceId): boolean {
	const meta = getPanelMountMeta(panelId);
	if (!meta || !meta.isVisible) return false;
	return (
		layoutStore.editMode ||
		meta.hasTabHeader ||
		isCustomPanelId(panelId) ||
		layoutStore.maximizedPanelId === panelId
	);
}

function canDragPanel(panelId: PanelInstanceId): boolean {
	if (
		!layoutStore.editMode ||
		layoutStore.projection.isResponsiveFallback ||
		layoutStore.maximizedPanelId !== null
	) {
		return false;
	}
	return !isPanelLocked(panelId);
}

function isDraggingPanel(panelId: PanelInstanceId): boolean {
	const session = layoutStore.activeSession;
	return session.status === 'active-tier1-panel' && session.panelId === panelId;
}

function canCloseOrCollapsePanel(panelId: PanelInstanceId): boolean {
	const desc = resolvePanelDescriptor(panelId, layoutStore.workspace.customPanels);
	if (!desc) return false;
	return desc.closable && !desc.mandatoryInScenes.includes(layoutStore.currentScene);
}

function resolvePanelTitle(panelId: PanelInstanceId): string {
	const desc = resolvePanelDescriptor(panelId, layoutStore.workspace.customPanels);
	if (!desc) return panelId;
	if (desc.titleKey) {
		const translated = t(desc.titleKey);
		if (
			translated &&
			translated !== desc.titleKey &&
			!translated.startsWith('(L#')
		) {
			return translated.replace(/<[^>]*>/g, '').trim() || desc.fallbackTitle;
		}
	}
	return desc.fallbackTitle;
}

function handleTabSelect(currentPanelId: PanelInstanceId, targetTabId: PanelInstanceId): void {
	const leafId = getPanelLeafId(currentPanelId);
	if (!leafId) return;
	layoutStore.setActiveTab(leafId, targetTabId);
}

function handleQuickSplit(panelId: PanelInstanceId, direction: SplitDirection): void {
	if (isPanelLocked(panelId)) return;
	const leafId = getPanelLeafId(panelId);
	const tabs = getPanelLeafTabs(panelId);
	const zone: DropZone5 = direction === 'row' ? 'right' : 'bottom';
	if (leafId && tabs.length > 1 && layoutStore.canDockPanelAt(panelId, leafId, zone)) {
		layoutStore.dockOrSwapPanel(panelId, leafId, zone);
		return;
	}
	layoutStore.splitPanelQuick(panelId, direction);
}

function handleTogglePanelLock(panelId: PanelInstanceId): void {
	const leafId = getPanelLeafId(panelId);
	if (!leafId) return;
	layoutStore.toggleLeafLock(leafId);
}

function handleClosePanel(panelId: PanelInstanceId): void {
	if (isPanelLocked(panelId)) return;
	if (isCustomPanelId(panelId)) {
		layoutStore.removeCustomBoardPanel(panelId);
		return;
	}
	layoutStore.togglePanelCollapsed(panelId, true);
}

function handleAddCustomBoard(): void {
	const count = Object.keys(layoutStore.workspace.customPanels).length + 1;
	layoutStore.createCustomBoardPanel(`위젯 보드 ${count}`, [layoutStore.currentScene]);
	openMenu.value = null;
}

function handleExportJson(): void {
	const json = layoutStore.exportWorkspaceJson();
	const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = url;
	anchor.download = `kkutu-layout-${new Date().toISOString().slice(0, 10)}.json`;
	document.body.appendChild(anchor);
	anchor.click();
	document.body.removeChild(anchor);
	URL.revokeObjectURL(url);
	openMenu.value = null;
	showToast('레이아웃 JSON 파일을 내보냈습니다.');
}

function triggerImportFile(): void {
	openMenu.value = null;
	fileInputRef.value?.click();
}

function handleImportFileSelected(e: Event): void {
	const input = e.target as HTMLInputElement;
	const file = input.files?.[0];
	input.value = '';
	if (!file) return;
	const reader = new FileReader();
	reader.onload = () => {
		const raw = typeof reader.result === 'string' ? reader.result : '';
		const res = layoutStore.importWorkspaceJson(raw);
		showToast(res.ok ? '레이아웃을 성공적으로 불러왔습니다.' : res.error || '불러오기 실패');
	};
	reader.onerror = () => {
		showToast('파일을 읽는 중 오류가 발생했습니다.');
	};
	reader.readAsText(file, 'utf-8');
}

function handleSavePreset(): void {
	const name = newPresetName.value.trim() || `프리셋 ${presetList.value.length + 1}`;
	layoutStore.savePreset(name);
	newPresetName.value = '';
	showToast(`프리셋 '${name}' 저장됨`);
}

function handleLoadPreset(presetId: string): void {
	layoutStore.loadPreset(presetId);
	openMenu.value = null;
	showToast('프리셋을 적용했습니다.');
}

function handleResetCurrentScene(): void {
	layoutStore.resetCurrentSceneToDefault();
	openMenu.value = null;
}

function handleResetAll(): void {
	layoutStore.resetAllToDefault();
	openMenu.value = null;
}

function handleUndo(): void {
	layoutStore.undoLayout();
}

function handleRedo(): void {
	layoutStore.redoLayout();
}

function handleEqualizeSplits(): void {
	layoutStore.equalizeCurrentSceneSplits();
	openMenu.value = null;
}

function handleToggleLockAll(): void {
	layoutStore.setAllPanelsLocked(!layoutStore.allPanelsLocked);
	openMenu.value = null;
}

function handleToggleManagedPanel(panelId: PanelInstanceId): void {
	layoutStore.togglePanelCollapsed(panelId);
}

function isEditableFocusTarget(target: EventTarget | null): boolean {
	const checkEl = (el: EventTarget | null): boolean => {
		if (!(el instanceof HTMLElement)) return false;
		const tag = el.tagName;
		if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
		if (el.isContentEditable) return true;
		return el.closest('[contenteditable="true"]') !== null;
	};
	return checkEl(target) || checkEl(document.activeElement);
}

function handleGlobalKeyDown(e: KeyboardEvent): void {
	if (isEditableFocusTarget(e.target)) {
		return;
	}

	if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 'l') {
		e.preventDefault();
		layoutStore.toggleEditMode();
		openMenu.value = null;
		return;
	}

	if (!layoutStore.editMode) return;

	if (e.key === 'Escape' && openMenu.value !== null) {
		openMenu.value = null;
		return;
	}

	const isMod = e.ctrlKey || e.metaKey;
	if (!isMod || e.altKey) return;

	const keyLower = e.key.toLowerCase();
	if (keyLower === 'z' && !e.shiftKey) {
		if (layoutStore.undoCount > 0) {
			e.preventDefault();
			layoutStore.undoLayout();
		}
		return;
	}

	if (keyLower === 'y' || (keyLower === 'z' && e.shiftKey)) {
		if (layoutStore.redoCount > 0) {
			e.preventDefault();
			layoutStore.redoLayout();
		}
	}
}

function handleGlobalClickCloseMenu(e: MouseEvent): void {
	if (openMenu.value === null) return;
	const target = e.target;
	if (target instanceof Element && target.closest('.kk-pro-menubar')) {
		return;
	}
	openMenu.value = null;
}

function findSplitNode(node: LayoutNode, splitNodeId: string): SplitNode | null {
	if (node.type === 'leaf') return null;
	if (node.id === splitNodeId) return node;
	for (const child of node.children) {
		const found = findSplitNode(child, splitNodeId);
		if (found) return found;
	}
	return null;
}

function computeSubtreeProjectedBounds(
	node: LayoutNode,
	leafMap: ReadonlyMap<string, ProjectedLeafSlot>
): IntegerRect | null {
	if (node.type === 'leaf') {
		const slot = leafMap.get(node.id);
		return slot ? slot.rect : null;
	}
	let minX = Number.POSITIVE_INFINITY;
	let minY = Number.POSITIVE_INFINITY;
	let maxX = Number.NEGATIVE_INFINITY;
	let maxY = Number.NEGATIVE_INFINITY;

	for (const child of node.children) {
		const childRect = computeSubtreeProjectedBounds(child, leafMap);
		if (!childRect) continue;
		if (childRect.x < minX) minX = childRect.x;
		if (childRect.y < minY) minY = childRect.y;
		if (childRect.x + childRect.width > maxX) maxX = childRect.x + childRect.width;
		if (childRect.y + childRect.height > maxY) maxY = childRect.y + childRect.height;
	}

	if (!Number.isFinite(minX) || !Number.isFinite(minY)) {
		return null;
	}
	return {
		x: minX,
		y: minY,
		width: Math.max(0, maxX - minX),
		height: Math.max(0, maxY - minY),
	};
}

function measureOuterSashSnapshot(
	splitNodeId: string,
	gutterIndex: number
): SashMeasurementSnapshot | null {
	const scene = layoutStore.currentScene;
	const root = layoutStore.workspace.scenes[scene].root;
	const splitNode = findSplitNode(root, splitNodeId);
	if (!splitNode) return null;
	if (gutterIndex < 0 || gutterIndex >= splitNode.children.length - 1) return null;

	const splitBounds = computeSubtreeProjectedBounds(splitNode, leafByIdMap.value);
	if (!splitBounds) return null;

	const activeVisible = layoutStore.runtimeVisiblePanels;
	const gPx = layoutStore.gutterPx;
	let activeChildCount = 0;
	for (const child of splitNode.children) {
		const m = computeNodeMinSize(child, layoutStore.workspace, activeVisible, gPx);
		if (m.minWidthPx > 0 && m.minHeightPx > 0) activeChildCount += 1;
	}

	const totalGuttersPx = Math.max(0, activeChildCount - 1) * gPx;
	const availableTrackPx =
		splitNode.direction === 'row'
			? Math.max(1, splitBounds.width - totalGuttersPx)
			: Math.max(1, splitBounds.height - totalGuttersPx);

	const leftMinBox = computeNodeMinSize(
		splitNode.children[gutterIndex],
		layoutStore.workspace,
		activeVisible,
		gPx
	);
	const rightMinBox = computeNodeMinSize(
		splitNode.children[gutterIndex + 1],
		layoutStore.workspace,
		activeVisible,
		gPx
	);

	const leftMinPx =
		splitNode.direction === 'row' ? leftMinBox.minWidthPx : leftMinBox.minHeightPx;
	const rightMinPx =
		splitNode.direction === 'row' ? rightMinBox.minWidthPx : rightMinBox.minHeightPx;

	return {
		splitNodeId: splitNode.id,
		gutterIndex,
		direction: splitNode.direction,
		availableTrackPx,
		initialSizes: [...splitNode.sizes],
		minRatioLeft: Math.min(0.9, Math.max(0.05, leftMinPx / availableTrackPx)),
		minRatioRight: Math.min(0.9, Math.max(0.05, rightMinPx / availableTrackPx)),
	};
}

function measureInnerGutterSnapshot(
	panelId: PanelInstanceId,
	rowId: string,
	gutterIndex: number
): InnerGutterMeasurementSnapshot | null {
	const inner = layoutStore.workspace.panelInnerLayouts[panelId];
	if (!inner || inner.mode !== 'flow-board') return null;

	const row = inner.rows.find((r) => r.id === rowId);
	if (!row || gutterIndex < 0 || gutterIndex >= row.columns.length - 1) return null;

	const root = workbenchRootRef.value;
	if (!root) return null;

	const rowEl = root.querySelector<HTMLElement>(
		`[data-panel-slot-id="${CSS.escape(panelId)}"] [data-inner-row-id="${CSS.escape(rowId)}"]`
	);
	if (!rowEl) return null;

	const totalGaps = Math.max(0, row.columns.length - 1) * inner.gapPx;
	const availableRowWidthPx = Math.max(1, rowEl.clientWidth - totalGaps);

	const computeColMinW = (colIndex: number): number => {
		const col = row.columns[colIndex];
		let minW = col.minWidthPx ?? 120;
		for (const blockId of col.blockIds) {
			const entity = layoutStore.workspace.blocksById[blockId];
			if (!entity) continue;
			const desc = GLOBAL_WIDGET_REGISTRY[entity.widgetType];
			if (desc && desc.minWidthPx > minW) {
				minW = desc.minWidthPx;
			}
		}
		return minW;
	};

	const leftMinW = computeColMinW(gutterIndex);
	const rightMinW = computeColMinW(gutterIndex + 1);

	return {
		panelId,
		rowId,
		gutterIndex,
		availableRowWidthPx,
		initialRatios: [...row.ratios],
		minRatioLeft: Math.min(0.85, Math.max(0.1, leftMinW / availableRowWidthPx)),
		minRatioRight: Math.min(0.85, Math.max(0.1, rightMinW / availableRowWidthPx)),
	};
}

function findPanelScrollContainerEl(panelId: PanelInstanceId): HTMLElement | null {
	const root = workbenchRootRef.value;
	if (!root) return null;
	const escaped = CSS.escape(panelId);
	const explicit = root.querySelector<HTMLElement>(
		`[data-panel-scroll-host="${escaped}"] [data-inner-scroll-container="true"]`
	);
	if (explicit) return explicit;
	const productBody = root.querySelector<HTMLElement>(
		`[data-panel-slot-id="${escaped}"] .product-body`
	);
	if (productBody) return productBody;
	return root.querySelector<HTMLElement>(`[data-panel-scroll-host="${escaped}"]`);
}

function hitTestInnerBlockDropTarget(
	sourcePanelId: PanelInstanceId,
	draggingBlockId: BlockId,
	clientX: number,
	clientY: number,
	boundaryMode: BlockDragBoundaryMode
): BlockDropTarget | null {
	const root = workbenchRootRef.value;
	if (!root) return null;

	const candidatePanelIds: PanelInstanceId[] =
		boundaryMode === 'confined-to-panel'
			? [sourcePanelId]
			: mountedPanelIds.value.filter((pId) => {
					const inner = layoutStore.workspace.panelInnerLayouts[pId];
					return Boolean(inner && inner.mode === 'flow-board' && isPanelVisible(pId));
				});

	for (const candidatePanelId of candidatePanelIds) {
		const panelEl = root.querySelector<HTMLElement>(
			`[data-panel-slot-id="${CSS.escape(candidatePanelId)}"]`
		);
		if (!panelEl) continue;
		const panelRect = panelEl.getBoundingClientRect();
		if (
			clientX < panelRect.left ||
			clientX > panelRect.right ||
			clientY < panelRect.top ||
			clientY > panelRect.bottom
		) {
			continue;
		}

		const inner = layoutStore.workspace.panelInnerLayouts[candidatePanelId];
		if (!inner || inner.mode !== 'flow-board') continue;

		const blockEls = panelEl.querySelectorAll<HTMLElement>('[data-inner-block-id]');
		for (let i = 0; i < blockEls.length; i++) {
			const blockEl = blockEls[i];
			const bId = blockEl.getAttribute('data-inner-block-id');
			if (!bId || bId === draggingBlockId) continue;

			const rect = blockEl.getBoundingClientRect();
			if (
				clientX < rect.left ||
				clientX > rect.right ||
				clientY < rect.top ||
				clientY > rect.bottom
			) {
				continue;
			}

			const rowId = blockEl.getAttribute('data-inner-row-id') ?? '';
			const colId = blockEl.getAttribute('data-inner-col-id') ?? '';
			const blockIdx = Number.parseInt(
				blockEl.getAttribute('data-inner-block-index') ?? '0',
				10
			);
			if (!rowId || !colId || !Number.isFinite(blockIdx)) continue;

			const relX = (clientX - rect.left) / Math.max(1, rect.width);
			const relY = (clientY - rect.top) / Math.max(1, rect.height);

			if (inner.variant === 'notion-stack' && (relX <= 0.2 || relX >= 0.8)) {
				const side: 'left' | 'right' = relX <= 0.2 ? 'left' : 'right';
				return {
					kind: 'split-row-col',
					targetPanelId: candidatePanelId,
					rowId,
					referenceColId: colId,
					side,
					indicatorRect: {
						x: Math.round(
							(side === 'left' ? rect.left : rect.right - 4) - panelRect.left
						),
						y: Math.round(rect.top - panelRect.top),
						width: 4,
						height: Math.round(rect.height),
					},
				};
			}

			const insertAfter = relY >= 0.5;
			return {
				kind: 'reorder-in-col',
				targetPanelId: candidatePanelId,
				rowId,
				colId,
				insertIndex: insertAfter ? blockIdx + 1 : blockIdx,
				indicatorRect: {
					x: Math.round(rect.left - panelRect.left),
					y: Math.round((insertAfter ? rect.bottom - 2 : rect.top - 2) - panelRect.top),
					width: Math.round(rect.width),
					height: 4,
				},
			};
		}

		const colEls = panelEl.querySelectorAll<HTMLElement>('[data-inner-col-id]');
		for (let i = 0; i < colEls.length; i++) {
			const colEl = colEls[i];
			const rect = colEl.getBoundingClientRect();
			if (
				clientX < rect.left ||
				clientX > rect.right ||
				clientY < rect.top ||
				clientY > rect.bottom
			) {
				continue;
			}
			const rowId = colEl.getAttribute('data-inner-row-id') ?? '';
			const colId = colEl.getAttribute('data-inner-col-id') ?? '';
			if (!rowId || !colId) continue;
			const row = inner.rows.find((r) => r.id === rowId);
			const col = row?.columns.find((c) => c.id === colId);
			if (!col) continue;

			return {
				kind: 'reorder-in-col',
				targetPanelId: candidatePanelId,
				rowId,
				colId,
				insertIndex: col.blockIds.length,
				indicatorRect: {
					x: Math.round(rect.left - panelRect.left),
					y: Math.round(rect.bottom - 4 - panelRect.top),
					width: Math.round(rect.width),
					height: 4,
				},
			};
		}

		return {
			kind: 'insert-new-row',
			targetPanelId: candidatePanelId,
			insertRowIndex: inner.rows.length,
			indicatorRect: {
				x: 12,
				y: Math.max(12, Math.round(panelRect.height - 16)),
				width: Math.max(40, Math.round(panelRect.width - 24)),
				height: 4,
			},
		};
	}

	return null;
}

function scheduleContainerMeasure(): void {
	if (resizeRafId !== null) return;
	resizeRafId = window.requestAnimationFrame(() => {
		resizeRafId = null;
		const el = workbenchRootRef.value;
		if (!el || !el.isConnected) return;
		layoutStore.setContainerSize(el.clientWidth, el.clientHeight);
	});
}

onMounted(() => {
	const root = workbenchRootRef.value;
	if (!root) return;

	layoutStore.setContainerSize(root.clientWidth, root.clientHeight);

	if (typeof ResizeObserver !== 'undefined') {
		resizeObserver = new ResizeObserver(() => {
			scheduleContainerMeasure();
		});
		resizeObserver.observe(root);
	}

	window.addEventListener('keydown', handleGlobalKeyDown);
	window.addEventListener('click', handleGlobalClickCloseMenu);

	coordinator = new LayoutPointerCoordinator({
		getRootElement: () => workbenchRootRef.value,
		isLayoutEditUnlocked: () => layoutStore.editMode,
		getBlockBoundaryMode: () => layoutStore.blockBoundaryMode,
		getProjectedLeaves: () => layoutStore.projection.leaves,
		canDockPanelAt: (panelId, targetLeafId, zone) =>
			layoutStore.canDockPanelAt(panelId, targetLeafId, zone),
		measureOuterSash: measureOuterSashSnapshot,
		measureInnerGutter: measureInnerGutterSnapshot,
		findPanelScrollContainer: findPanelScrollContainerEl,
		hitTestInnerBlockDrop: hitTestInnerBlockDropTarget,
		onSessionChange: (session) => layoutStore.setActiveSession(session),
		onLiveOuterSashDelta: (
			splitNodeId,
			gutterIndex,
			initialSizes,
			deltaRatio,
			minRatioLeft,
			minRatioRight
		) => {
			layoutStore.applyLiveOuterSashResize(
				splitNodeId,
				gutterIndex,
				initialSizes,
				deltaRatio,
				minRatioLeft,
				minRatioRight
			);
		},
		onLiveInnerGutterDelta: (
			panelId,
			rowId,
			gutterIndex,
			initialRatios,
			deltaRatio,
			minRatioLeft,
			minRatioRight
		) => {
			layoutStore.applyLiveInnerGutterResize(
				panelId,
				rowId,
				gutterIndex,
				initialRatios,
				deltaRatio,
				minRatioLeft,
				minRatioRight
			);
		},
		onCommitPanelDock: (panelId, targetLeafId, zone) => {
			layoutStore.dockOrSwapPanel(panelId, targetLeafId, zone);
		},
		onCommitBlockDrop: (blockId, sourcePanelId, dropTarget) => {
			layoutStore.moveBlock(blockId, sourcePanelId, dropTarget);
		},
		onCommitResizeEnd: () => {
			layoutStore.commitResizeEnd();
		},
		onRollbackResize: (session) => {
			layoutStore.rollbackLiveResize(session);
		},
	});

	coordinator.mount();
	layoutStore.attachCoordinator(coordinator);
});

onUnmounted(() => {
	window.removeEventListener('keydown', handleGlobalKeyDown);
	window.removeEventListener('click', handleGlobalClickCloseMenu);

	if (toastTimerId !== null) {
		window.clearTimeout(toastTimerId);
		toastTimerId = null;
	}
	if (resizeRafId !== null) {
		window.cancelAnimationFrame(resizeRafId);
		resizeRafId = null;
	}
	if (resizeObserver) {
		resizeObserver.disconnect();
		resizeObserver = null;
	}
	if (coordinator) {
		layoutStore.detachCoordinator(coordinator);
		coordinator.dispose();
		coordinator = null;
	}
});
</script>
