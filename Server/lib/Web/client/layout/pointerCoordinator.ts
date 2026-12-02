import type {
	ActivePointerSession,
	BlockDragBoundaryMode,
	BlockDropTarget,
	BlockId,
	DropZone5,
	IntegerRect,
	PanelInstanceId,
	ProjectedLeafSlot,
	SplitDirection,
} from './layoutTypes';
import { DEFAULT_BLOCK_BOUNDARY_MODE } from './layoutEngine';

export interface SashMeasurementSnapshot {
	splitNodeId: string;
	gutterIndex: number;
	direction: SplitDirection;
	availableTrackPx: number;
	initialSizes: number[];
	minRatioLeft: number;
	minRatioRight: number;
}

export interface InnerGutterMeasurementSnapshot {
	panelId: PanelInstanceId;
	rowId: string;
	gutterIndex: number;
	availableRowWidthPx: number;
	initialRatios: number[];
	minRatioLeft: number;
	minRatioRight: number;
}

export interface CoordinatorHostAdapter {
	getRootElement: () => HTMLElement | null;
	isLayoutEditUnlocked: () => boolean;
	getBlockBoundaryMode: () => BlockDragBoundaryMode;
	getProjectedLeaves: () => readonly ProjectedLeafSlot[];
	canDockPanelAt: (
		panelId: PanelInstanceId,
		targetLeafId: string,
		zone: DropZone5
	) => boolean;
	measureOuterSash: (splitNodeId: string, gutterIndex: number) => SashMeasurementSnapshot | null;
	measureInnerGutter: (
		panelId: PanelInstanceId,
		rowId: string,
		gutterIndex: number
	) => InnerGutterMeasurementSnapshot | null;
	findPanelScrollContainer: (panelId: PanelInstanceId) => HTMLElement | null;
	hitTestInnerBlockDrop: (
		sourcePanelId: PanelInstanceId,
		blockId: BlockId,
		clientX: number,
		clientY: number,
		boundaryMode: BlockDragBoundaryMode
	) => BlockDropTarget | null;
	onSessionChange: (session: ActivePointerSession) => void;
	onLiveOuterSashDelta: (
		splitNodeId: string,
		gutterIndex: number,
		initialSizes: readonly number[],
		deltaRatio: number,
		minRatioLeft: number,
		minRatioRight: number
	) => void;
	onLiveInnerGutterDelta: (
		panelId: PanelInstanceId,
		rowId: string,
		gutterIndex: number,
		initialRatios: readonly number[],
		deltaRatio: number,
		minRatioLeft: number,
		minRatioRight: number
	) => void;
	onCommitPanelDock: (
		panelId: PanelInstanceId,
		targetLeafId: string,
		zone: DropZone5
	) => void;
	onCommitBlockDrop: (
		blockId: BlockId,
		sourcePanelId: PanelInstanceId,
		dropTarget: BlockDropTarget,
		boundaryMode: BlockDragBoundaryMode
	) => void;
	onCommitResizeEnd: () => void;
	onRollbackResize: (session: ActivePointerSession) => void;
}

const MOUSE_DRAG_SLOP_PX = 5;
const SASH_DRAG_SLOP_PX = 2;
const TOUCH_CANCEL_SCROLL_SLOP_PX = 8;
const TOUCH_LONG_PRESS_MS = 180;
const AUTO_SCROLL_EDGE_ZONE_PX = 36;
const AUTO_SCROLL_MAX_STEP_PX = 14;
const MAGNETIC_SNAP_POINTS: readonly number[] = [0.25, 1 / 3, 0.5, 2 / 3, 0.75];
const MAGNETIC_SNAP_THRESHOLD = 0.015;

export function compute5ZoneHit(
	rect: IntegerRect,
	localX: number,
	localY: number
): {
	zone: DropZone5;
	previewRect: IntegerRect;
} {
	const w = Math.max(1, rect.width);
	const h = Math.max(1, rect.height);
	const u = Math.max(0, Math.min(1, localX / w));
	const v = Math.max(0, Math.min(1, localY / h));

	if (u >= 0.25 && u <= 0.75 && v >= 0.25 && v <= 0.75) {
		return { zone: 'center', previewRect: { ...rect } };
	}

	if (v < u && u + v < 1) {
		return {
			zone: 'top',
			previewRect: {
				x: rect.x,
				y: rect.y,
				width: rect.width,
				height: Math.round(rect.height / 2),
			},
		};
	}
	if (v > u && u + v > 1) {
		const halfH = Math.round(rect.height / 2);
		return {
			zone: 'bottom',
			previewRect: {
				x: rect.x,
				y: rect.y + rect.height - halfH,
				width: rect.width,
				height: halfH,
			},
		};
	}
	if (v >= u && u + v <= 1) {
		return {
			zone: 'left',
			previewRect: {
				x: rect.x,
				y: rect.y,
				width: Math.round(rect.width / 2),
				height: rect.height,
			},
		};
	}

	const halfW = Math.round(rect.width / 2);
	return {
		zone: 'right',
		previewRect: {
			x: rect.x + rect.width - halfW,
			y: rect.y,
			width: halfW,
			height: rect.height,
		},
	};
}

export class LayoutPointerCoordinator {
	private session: ActivePointerSession = { status: 'idle' };
	private listenerAbort: AbortController | null = null;
	private moveRafId: number | null = null;
	private autoScrollRafId: number | null = null;
	private capturedElement: HTMLElement | null = null;
	private capturedPointerId: number | null = null;
	private savedBodyStyle: { userSelect: string; cursor: string } | null = null;
	private latestMoveEvent: { clientX: number; clientY: number; altKey: boolean } | null = null;

	constructor(private readonly host: CoordinatorHostAdapter) {}

	public mount(): void {
		this.dispose();
		const root = this.host.getRootElement();
		if (!root) return;

		const abort = new AbortController();
		this.listenerAbort = abort;
		const opts: AddEventListenerOptions = { signal: abort.signal };

		root.addEventListener('pointerdown', this.handlePointerDown, opts);
		window.addEventListener('pointermove', this.handlePointerMove, opts);
		window.addEventListener('pointerup', this.handlePointerUp, opts);
		window.addEventListener('pointercancel', this.handlePointerCancel, opts);
		window.addEventListener('lostpointercapture', this.handleLostPointerCapture, opts);
		window.addEventListener('blur', this.handleWindowBlur, opts);
		document.addEventListener('visibilitychange', this.handleVisibilityChange, opts);
		window.addEventListener('keydown', this.handleKeyDown, opts);
	}

	public dispose(): void {
		this.abortSession('dispose');
		if (this.listenerAbort) {
			this.listenerAbort.abort();
			this.listenerAbort = null;
		}
	}

	public onSceneChanged(): void {
		if (this.session.status !== 'idle') {
			this.abortSession('scene-changed');
		}
	}

	public getSession(): ActivePointerSession {
		return this.session;
	}

	private updateSession(next: ActivePointerSession): void {
		this.session = next;
		const root = this.host.getRootElement();
		if (root) {
			if (next.status === 'idle' || next.status === 'arming') {
				root.removeAttribute('data-active-drag');
			} else if (
				next.status === 'active-tier1-panel' ||
				next.status === 'active-tier1-sash'
			) {
				root.setAttribute('data-active-drag', 'tier1');
			} else {
				root.setAttribute('data-active-drag', 'tier2');
			}
		}
		this.host.onSessionChange(next);
	}

	private lockBodyInteraction(cursor: string): void {
		if (!this.savedBodyStyle) {
			this.savedBodyStyle = {
				userSelect: document.body.style.userSelect,
				cursor: document.body.style.cursor,
			};
		}
		document.body.style.userSelect = 'none';
		document.body.style.cursor = cursor;
	}

	private restoreBodyInteraction(): void {
		if (!this.savedBodyStyle) return;
		document.body.style.userSelect = this.savedBodyStyle.userSelect;
		document.body.style.cursor = this.savedBodyStyle.cursor;
		this.savedBodyStyle = null;
	}

	private safeReleaseCapture(): void {
		if (this.capturedElement && this.capturedPointerId !== null) {
			try {
				if (this.capturedElement.hasPointerCapture(this.capturedPointerId)) {
					this.capturedElement.releasePointerCapture(this.capturedPointerId);
				}
			} catch {
				// Detached or hidden DOM element may throw InvalidStateError
			}
		}
		this.capturedElement = null;
		this.capturedPointerId = null;
	}

	private clearPendingTimers(): void {
		if (this.session.status === 'arming' && this.session.longPressTimerId !== null) {
			window.clearTimeout(this.session.longPressTimerId);
		}
		if (this.moveRafId !== null) {
			window.cancelAnimationFrame(this.moveRafId);
			this.moveRafId = null;
		}
		if (this.autoScrollRafId !== null) {
			window.cancelAnimationFrame(this.autoScrollRafId);
			this.autoScrollRafId = null;
		}
		this.latestMoveEvent = null;
	}

	public abortSession(_reason: string): void {
		const prev = this.session;
		this.clearPendingTimers();
		if (prev.status !== 'idle') {
			this.updateSession({ status: 'idle' });
		}
		this.safeReleaseCapture();
		this.restoreBodyInteraction();

		if (prev.status === 'active-tier1-sash' || prev.status === 'active-tier2-gutter') {
			this.host.onRollbackResize(prev);
		}
	}

	private readonly handlePointerDown = (e: PointerEvent): void => {
		if (this.session.status !== 'idle') return;
		if (e.pointerType === 'mouse' && e.button !== 0) return;

		const target = e.target;
		if (!(target instanceof Element)) return;

		const interactiveBlocker = target.closest(
			'input, textarea, button, select, a, canvas, [contenteditable="true"], [data-no-drag]'
		);
		if (interactiveBlocker) return;

		const handleEl = target.closest<HTMLElement>('[data-drag-scope]');
		if (!handleEl) return;

		const rawScope = handleEl.getAttribute('data-drag-scope');
		if (
			rawScope !== 'tier1-panel' &&
			rawScope !== 'tier1-sash' &&
			rawScope !== 'tier2-block' &&
			rawScope !== 'tier2-gutter'
		) {
			return;
		}

		if (
			(rawScope === 'tier1-panel' || rawScope === 'tier2-block') &&
			!this.host.isLayoutEditUnlocked()
		) {
			return;
		}

		const targetId = handleEl.getAttribute('data-drag-id') ?? '';
		if (!targetId) return;

		const ownerPanelId = (handleEl.getAttribute('data-panel-id') ||
			null) as PanelInstanceId | null;
		const ownerLeafId = handleEl.getAttribute('data-leaf-id') || null;
		const rawGutterIdx = handleEl.getAttribute('data-gutter-index');
		const gutterIndex = rawGutterIdx !== null ? Number.parseInt(rawGutterIdx, 10) : null;

		let longPressTimerId: number | null = null;
		if (
			e.pointerType === 'touch' &&
			(rawScope === 'tier1-panel' || rawScope === 'tier2-block')
		) {
			longPressTimerId = window.setTimeout(() => {
				if (
					this.session.status === 'arming' &&
					this.session.pointerId === e.pointerId
				) {
					this.promoteArmingToActive(
						this.session.startClientX,
						this.session.startClientY
					);
				}
			}, TOUCH_LONG_PRESS_MS);
		}

		this.updateSession({
			status: 'arming',
			pointerId: e.pointerId,
			pointerType: e.pointerType,
			scope: rawScope,
			targetId,
			ownerPanelId,
			ownerLeafId,
			gutterIndex: gutterIndex !== null && Number.isFinite(gutterIndex) ? gutterIndex : null,
			handleElement: handleEl,
			startClientX: e.clientX,
			startClientY: e.clientY,
			longPressTimerId,
		});
	};

	private promoteArmingToActive(currentClientX: number, currentClientY: number): void {
		if (this.session.status !== 'arming') return;
		const arm = this.session;
		if (arm.longPressTimerId !== null) {
			window.clearTimeout(arm.longPressTimerId);
		}

		if (!arm.handleElement.isConnected || arm.handleElement.offsetParent === null) {
			this.abortSession('handle-disconnected-or-hidden');
			return;
		}

		try {
			arm.handleElement.setPointerCapture(arm.pointerId);
			this.capturedElement = arm.handleElement;
			this.capturedPointerId = arm.pointerId;
		} catch {
			this.abortSession('capture-failed');
			return;
		}

		if (arm.scope === 'tier1-panel') {
			if (!arm.ownerLeafId) {
				this.abortSession('missing-leaf-id');
				return;
			}
			this.lockBodyInteraction('grabbing');
			this.updateSession({
				status: 'active-tier1-panel',
				pointerId: arm.pointerId,
				panelId: arm.targetId as PanelInstanceId,
				sourceLeafId: arm.ownerLeafId,
				targetLeafId: null,
				zone: null,
				previewRect: null,
				canDrop: false,
				pointerClientX: currentClientX,
				pointerClientY: currentClientY,
			});
			this.processActiveMove(currentClientX, currentClientY);
			return;
		}

		if (arm.scope === 'tier1-sash') {
			if (arm.gutterIndex === null) {
				this.abortSession('missing-gutter-index');
				return;
			}
			const snap = this.host.measureOuterSash(arm.targetId, arm.gutterIndex);
			if (!snap || snap.availableTrackPx <= 0) {
				this.abortSession('invalid-sash-measurement');
				return;
			}
			this.lockBodyInteraction(snap.direction === 'row' ? 'col-resize' : 'row-resize');
			const leftInit = snap.initialSizes[snap.gutterIndex] ?? 0.5;
			const rightInit = snap.initialSizes[snap.gutterIndex + 1] ?? 0.5;
			this.updateSession({
				status: 'active-tier1-sash',
				pointerId: arm.pointerId,
				splitNodeId: snap.splitNodeId,
				gutterIndex: snap.gutterIndex,
				direction: snap.direction,
				availableTrackPx: snap.availableTrackPx,
				startClientPos: snap.direction === 'row' ? arm.startClientX : arm.startClientY,
				initialSizes: [...snap.initialSizes],
				minRatioLeft: snap.minRatioLeft,
				minRatioRight: snap.minRatioRight,
				pointerClientX: currentClientX,
				pointerClientY: currentClientY,
				currentLeftRatio: leftInit,
				currentRightRatio: rightInit,
				snappedPercent: null,
			});
			return;
		}

		if (arm.scope === 'tier2-block') {
			if (!arm.ownerPanelId) {
				this.abortSession('missing-owner-panel');
				return;
			}
			const boundaryMode = this.host.getBlockBoundaryMode() ?? DEFAULT_BLOCK_BOUNDARY_MODE;
			this.lockBodyInteraction('grabbing');
			this.updateSession({
				status: 'active-tier2-block',
				pointerId: arm.pointerId,
				blockId: arm.targetId as BlockId,
				sourcePanelId: arm.ownerPanelId,
				boundaryMode,
				pointerClientX: currentClientX,
				pointerClientY: currentClientY,
				dropTarget: null,
			});
			this.processActiveMove(currentClientX, currentClientY);
			this.startTier2AutoScrollLoop();
			return;
		}

		if (arm.scope === 'tier2-gutter') {
			if (!arm.ownerPanelId || arm.gutterIndex === null) {
				this.abortSession('missing-inner-gutter-meta');
				return;
			}
			const snap = this.host.measureInnerGutter(
				arm.ownerPanelId,
				arm.targetId,
				arm.gutterIndex
			);
			if (!snap || snap.availableRowWidthPx <= 0) {
				this.abortSession('invalid-inner-gutter');
				return;
			}
			this.lockBodyInteraction('col-resize');
			this.updateSession({
				status: 'active-tier2-gutter',
				pointerId: arm.pointerId,
				panelId: snap.panelId,
				rowId: snap.rowId,
				gutterIndex: snap.gutterIndex,
				availableRowWidthPx: snap.availableRowWidthPx,
				startClientX: arm.startClientX,
				initialRatios: [...snap.initialRatios],
				minRatioLeft: snap.minRatioLeft,
				minRatioRight: snap.minRatioRight,
			});
		}
	}

	private readonly handlePointerMove = (e: PointerEvent): void => {
		if (this.session.status === 'idle') return;
		if (e.pointerId !== this.session.pointerId) return;

		if (this.session.status === 'arming') {
			const dx = e.clientX - this.session.startClientX;
			const dy = e.clientY - this.session.startClientY;
			const dist = Math.hypot(dx, dy);

			if (
				this.session.pointerType === 'touch' &&
				(this.session.scope === 'tier1-panel' || this.session.scope === 'tier2-block')
			) {
				if (dist >= TOUCH_CANCEL_SCROLL_SLOP_PX) {
					this.abortSession('touch-scroll-yield');
				}
				return;
			}

			const requiredSlop =
				this.session.scope === 'tier1-sash' || this.session.scope === 'tier2-gutter'
					? SASH_DRAG_SLOP_PX
					: MOUSE_DRAG_SLOP_PX;

			if (dist >= requiredSlop) {
				this.promoteArmingToActive(e.clientX, e.clientY);
			}
			return;
		}

		this.latestMoveEvent = { clientX: e.clientX, clientY: e.clientY, altKey: e.altKey };
		if (this.moveRafId !== null) return;

		this.moveRafId = window.requestAnimationFrame(() => {
			this.moveRafId = null;
			if (!this.latestMoveEvent) return;
			this.processActiveMove(
				this.latestMoveEvent.clientX,
				this.latestMoveEvent.clientY,
				this.latestMoveEvent.altKey
			);
		});
	};

	private processActiveMove(clientX: number, clientY: number, altKey: boolean = false): void {
		const cur = this.session;
		if (cur.status === 'idle' || cur.status === 'arming') return;

		if (cur.status === 'active-tier1-panel') {
			const root = this.host.getRootElement();
			if (!root || !root.isConnected) {
				this.abortSession('root-missing');
				return;
			}
			const rootBounds = root.getBoundingClientRect();
			const relX = clientX - rootBounds.left;
			const relY = clientY - rootBounds.top;

			let matchedLeaf: ProjectedLeafSlot | null = null;
			for (const leaf of this.host.getProjectedLeaves()) {
				const r = leaf.rect;
				if (
					relX >= r.x &&
					relX <= r.x + r.width &&
					relY >= r.y &&
					relY <= r.y + r.height
				) {
					matchedLeaf = leaf;
					break;
				}
			}

			if (!matchedLeaf) {
				this.updateSession({
					...cur,
					targetLeafId: null,
					zone: null,
					previewRect: null,
					canDrop: false,
					pointerClientX: clientX,
					pointerClientY: clientY,
				});
				return;
			}

			const hit = compute5ZoneHit(
				matchedLeaf.rect,
				relX - matchedLeaf.rect.x,
				relY - matchedLeaf.rect.y
			);
			const canDrop = this.host.canDockPanelAt(cur.panelId, matchedLeaf.leafId, hit.zone);

			this.updateSession({
				...cur,
				targetLeafId: matchedLeaf.leafId,
				zone: hit.zone,
				previewRect: hit.previewRect,
				canDrop,
				pointerClientX: clientX,
				pointerClientY: clientY,
			});
			return;
		}

		if (cur.status === 'active-tier1-sash') {
			const currentPos = cur.direction === 'row' ? clientX : clientY;
			const deltaPx = currentPos - cur.startClientPos;
			const rawDeltaRatio = deltaPx / cur.availableTrackPx;

			const baseLeft = cur.initialSizes[cur.gutterIndex] ?? 0.5;
			const baseRight = cur.initialSizes[cur.gutterIndex + 1] ?? 0.5;
			const pairSum = baseLeft + baseRight;
			const safeMinLeft = Math.max(0.01, Math.min(pairSum - 0.01, cur.minRatioLeft));
			const safeMinRight = Math.max(0.01, Math.min(pairSum - safeMinLeft, cur.minRatioRight));

			let effectiveLeft = Math.min(
				pairSum - safeMinRight,
				Math.max(safeMinLeft, baseLeft + rawDeltaRatio)
			);
			let snappedPercent: number | null = null;

			if (!altKey) {
				for (const targetSnap of MAGNETIC_SNAP_POINTS) {
					if (
						Math.abs(effectiveLeft - targetSnap) <= MAGNETIC_SNAP_THRESHOLD &&
						targetSnap >= safeMinLeft &&
						targetSnap <= pairSum - safeMinRight
					) {
						effectiveLeft = targetSnap;
						snappedPercent = Math.round(targetSnap * 1000) / 10;
						break;
					}
				}
			}

			const effectiveRight = Math.max(0.01, pairSum - effectiveLeft);
			const effectiveDeltaRatio = effectiveLeft - baseLeft;

			this.updateSession({
				...cur,
				pointerClientX: clientX,
				pointerClientY: clientY,
				currentLeftRatio: effectiveLeft,
				currentRightRatio: effectiveRight,
				snappedPercent,
			});

			this.host.onLiveOuterSashDelta(
				cur.splitNodeId,
				cur.gutterIndex,
				cur.initialSizes,
				effectiveDeltaRatio,
				cur.minRatioLeft,
				cur.minRatioRight
			);
			return;
		}

		if (cur.status === 'active-tier2-block') {
			const dropTarget = this.host.hitTestInnerBlockDrop(
				cur.sourcePanelId,
				cur.blockId,
				clientX,
				clientY,
				cur.boundaryMode
			);
			this.updateSession({
				...cur,
				pointerClientX: clientX,
				pointerClientY: clientY,
				dropTarget,
			});
			return;
		}

		if (cur.status === 'active-tier2-gutter') {
			const deltaPx = clientX - cur.startClientX;
			const deltaRatio = deltaPx / cur.availableRowWidthPx;
			this.host.onLiveInnerGutterDelta(
				cur.panelId,
				cur.rowId,
				cur.gutterIndex,
				cur.initialRatios,
				deltaRatio,
				cur.minRatioLeft,
				cur.minRatioRight
			);
		}
	}

	private startTier2AutoScrollLoop(): void {
		if (this.autoScrollRafId !== null) {
			window.cancelAnimationFrame(this.autoScrollRafId);
			this.autoScrollRafId = null;
		}

		const tick = (): void => {
			if (this.session.status !== 'active-tier2-block') {
				this.autoScrollRafId = null;
				return;
			}

			const activePanelId =
				this.session.dropTarget?.targetPanelId ?? this.session.sourcePanelId;
			const scrollEl = this.host.findPanelScrollContainer(activePanelId);

			if (!scrollEl || !scrollEl.isConnected || scrollEl.offsetParent === null) {
				this.abortSession('scroll-host-hidden-or-detached');
				return;
			}

			const rect = scrollEl.getBoundingClientRect();
			const py = this.session.pointerClientY;
			let scrollStep = 0;

			if (py >= rect.top && py < rect.top + AUTO_SCROLL_EDGE_ZONE_PX) {
				const intensity = 1 - (py - rect.top) / AUTO_SCROLL_EDGE_ZONE_PX;
				scrollStep = -Math.ceil(intensity * AUTO_SCROLL_MAX_STEP_PX);
			} else if (py <= rect.bottom && py > rect.bottom - AUTO_SCROLL_EDGE_ZONE_PX) {
				const intensity = 1 - (rect.bottom - py) / AUTO_SCROLL_EDGE_ZONE_PX;
				scrollStep = Math.ceil(intensity * AUTO_SCROLL_MAX_STEP_PX);
			}

			if (scrollStep !== 0) {
				const prevScrollTop = scrollEl.scrollTop;
				scrollEl.scrollTop += scrollStep;
				if (scrollEl.scrollTop !== prevScrollTop) {
					const refreshedDrop = this.host.hitTestInnerBlockDrop(
						this.session.sourcePanelId,
						this.session.blockId,
						this.session.pointerClientX,
						this.session.pointerClientY,
						this.session.boundaryMode
					);
					this.updateSession({
						...this.session,
						dropTarget: refreshedDrop,
					});
				}
			}

			this.autoScrollRafId = window.requestAnimationFrame(tick);
		};

		this.autoScrollRafId = window.requestAnimationFrame(tick);
	}

	private readonly handlePointerUp = (e: PointerEvent): void => {
		if (this.session.status === 'idle') return;
		if (e.pointerId !== this.session.pointerId) return;

		const finishing = this.session;
		this.clearPendingTimers();
		this.updateSession({ status: 'idle' });
		this.safeReleaseCapture();
		this.restoreBodyInteraction();

		if (finishing.status === 'active-tier1-panel') {
			if (finishing.canDrop && finishing.targetLeafId && finishing.zone) {
				this.host.onCommitPanelDock(
					finishing.panelId,
					finishing.targetLeafId,
					finishing.zone
				);
			}
			return;
		}

		if (finishing.status === 'active-tier2-block') {
			if (finishing.dropTarget) {
				this.host.onCommitBlockDrop(
					finishing.blockId,
					finishing.sourcePanelId,
					finishing.dropTarget,
					finishing.boundaryMode
				);
			}
			return;
		}

		if (
			finishing.status === 'active-tier1-sash' ||
			finishing.status === 'active-tier2-gutter'
		) {
			this.host.onCommitResizeEnd();
		}
	};

	private readonly handlePointerCancel = (e: PointerEvent): void => {
		if (this.session.status !== 'idle' && e.pointerId === this.session.pointerId) {
			this.abortSession('pointercancel');
		}
	};

	private readonly handleLostPointerCapture = (e: PointerEvent): void => {
		if (this.session.status !== 'idle' && e.pointerId === this.session.pointerId) {
			this.abortSession('lostpointercapture');
		}
	};

	private readonly handleWindowBlur = (): void => {
		if (this.session.status !== 'idle') {
			this.abortSession('window-blur');
		}
	};

	private readonly handleVisibilityChange = (): void => {
		if (document.hidden && this.session.status !== 'idle') {
			this.abortSession('document-hidden');
		}
	};

	private readonly handleKeyDown = (e: KeyboardEvent): void => {
		if (e.key === 'Escape' && this.session.status !== 'idle') {
			e.preventDefault();
			this.abortSession('escape-key');
		}
	};
}
