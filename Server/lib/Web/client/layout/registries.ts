import type {
	BlockId,
	BuiltinPanelId,
	CustomPanelId,
	CustomPanelMeta,
	GlobalWidgetDescriptor,
	JsonObject,
	MeWidgetTypeId,
	PanelDescriptor,
	PanelInstanceId,
	WidgetTypeId,
} from './layoutTypes';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const BUILTIN_PANEL_IDS: readonly BuiltinPanelId[] = [
	'userList',
	'roomList',
	'shop',
	'roomWaiting',
	'gameStage',
	'me',
	'chat',
] as const;

export function isCustomPanelId(id: string): id is CustomPanelId {
	return id.startsWith('board:') && id.slice('board:'.length).trim().length > 0;
}

export function isBuiltinPanelId(id: string): id is BuiltinPanelId {
	return (BUILTIN_PANEL_IDS as readonly string[]).includes(id);
}

export function isBlockId(value: unknown): value is BlockId {
	return (
		typeof value === 'string' &&
		value.startsWith('blk_') &&
		value.slice('blk_'.length).trim().length > 0
	);
}

export const BUILTIN_PANEL_REGISTRY: Record<BuiltinPanelId, PanelDescriptor> = {
	userList: {
		id: 'userList',
		kind: 'monolithic',
		titleKey: '',
		fallbackTitle: '접속자 목록',
		allowedScenes: ['lobby', 'room'],
		mandatoryInScenes: [],
		closable: true,
		baseMinWidthPx: 220,
		baseMinHeightPx: 180,
		preservesLegacyStageDom: true,
	},
	roomList: {
		id: 'roomList',
		kind: 'monolithic',
		titleKey: '',
		fallbackTitle: '방 목록',
		allowedScenes: ['lobby'],
		mandatoryInScenes: ['lobby'],
		closable: false,
		baseMinWidthPx: 420,
		baseMinHeightPx: 240,
		preservesLegacyStageDom: true,
	},
	shop: {
		id: 'shop',
		kind: 'monolithic',
		titleKey: 'Shop',
		fallbackTitle: '상점',
		allowedScenes: ['lobby'],
		mandatoryInScenes: [],
		closable: true,
		baseMinWidthPx: 420,
		baseMinHeightPx: 240,
		preservesLegacyStageDom: true,
	},
	roomWaiting: {
		id: 'roomWaiting',
		kind: 'monolithic',
		titleKey: 'Room',
		fallbackTitle: '대기실',
		allowedScenes: ['room'],
		mandatoryInScenes: ['room'],
		closable: false,
		baseMinWidthPx: 480,
		baseMinHeightPx: 260,
		preservesLegacyStageDom: true,
	},
	gameStage: {
		id: 'gameStage',
		kind: 'monolithic',
		titleKey: 'Game',
		fallbackTitle: '게임 스테이지',
		allowedScenes: ['game'],
		mandatoryInScenes: ['game'],
		closable: false,
		baseMinWidthPx: 640,
		baseMinHeightPx: 360,
		preservesLegacyStageDom: true,
	},
	me: {
		id: 'me',
		kind: 'me-panel',
		titleKey: 'Me',
		fallbackTitle: '내 정보',
		allowedScenes: ['lobby', 'room'],
		mandatoryInScenes: [],
		closable: true,
		baseMinWidthPx: 220,
		baseMinHeightPx: 180,
		preservesLegacyStageDom: true,
	},
	chat: {
		id: 'chat',
		kind: 'monolithic',
		titleKey: 'Chat',
		fallbackTitle: '채팅',
		allowedScenes: ['lobby', 'room', 'game'],
		mandatoryInScenes: ['lobby', 'room', 'game'],
		closable: false,
		baseMinWidthPx: 280,
		baseMinHeightPx: 150,
		preservesLegacyStageDom: true,
	},
};

export function resolvePanelDescriptor(
	panelId: PanelInstanceId,
	customPanels: Record<CustomPanelId, CustomPanelMeta>
): PanelDescriptor | null {
	if (isBuiltinPanelId(panelId)) {
		return BUILTIN_PANEL_REGISTRY[panelId];
	}
	if (isCustomPanelId(panelId)) {
		const meta = customPanels[panelId];
		if (!meta) return null;
		return {
			id: panelId,
			kind: 'custom-board',
			titleKey: '',
			fallbackTitle: meta.title || '커스텀 위젯 보드',
			allowedScenes: meta.allowedScenes.length > 0 ? meta.allowedScenes : ['lobby', 'room', 'game'],
			mandatoryInScenes: [],
			closable: true,
			baseMinWidthPx: 240,
			baseMinHeightPx: 180,
			preservesLegacyStageDom: false,
		};
	}
	return null;
}

export const ME_REQUIRED_WIDGET_TYPES: readonly MeWidgetTypeId[] = [
	'me:avatar',
	'me:level-exp',
	'me:okg-gauge',
	'me:record-summary',
] as const;

export const GLOBAL_WIDGET_REGISTRY: Record<WidgetTypeId, GlobalWidgetDescriptor> = {
	'me:avatar': {
		widgetType: 'me:avatar',
		titleKey: 'MeAvatar',
		fallbackTitle: '모레미 아바타',
		compatibleHostKinds: ['me-panel', 'custom-board'],
		singletonScope: 'workspace',
		minWidthPx: 120,
		minHeightPx: 120,
		defaultColSpan: 5,
		defaultRowSpan: 4,
		createDefaultState: (): JsonObject => ({ showEquipBadge: true }),
		sanitizeState: (raw: unknown): JsonObject => ({
			showEquipBadge:
				isPlainRecord(raw) && typeof raw.showEquipBadge === 'boolean'
					? raw.showEquipBadge
					: true,
		}),
	},
	'me:level-exp': {
		widgetType: 'me:level-exp',
		titleKey: 'MeLevelExp',
		fallbackTitle: '레벨 & 경험치',
		compatibleHostKinds: ['me-panel', 'custom-board'],
		singletonScope: 'workspace',
		minWidthPx: 150,
		minHeightPx: 64,
		defaultColSpan: 7,
		defaultRowSpan: 2,
		createDefaultState: (): JsonObject => ({ compact: false }),
		sanitizeState: (raw: unknown): JsonObject => ({
			compact: isPlainRecord(raw) && typeof raw.compact === 'boolean' ? raw.compact : false,
		}),
	},
	'me:okg-gauge': {
		widgetType: 'me:okg-gauge',
		titleKey: 'MeOkgGauge',
		fallbackTitle: '오끄감',
		compatibleHostKinds: ['me-panel', 'custom-board'],
		singletonScope: 'workspace',
		minWidthPx: 150,
		minHeightPx: 56,
		defaultColSpan: 12,
		defaultRowSpan: 2,
		createDefaultState: (): JsonObject => ({ showTooltip: true }),
		sanitizeState: (raw: unknown): JsonObject => ({
			showTooltip:
				isPlainRecord(raw) && typeof raw.showTooltip === 'boolean'
					? raw.showTooltip
					: true,
		}),
	},
	'me:record-summary': {
		widgetType: 'me:record-summary',
		titleKey: 'MeRecordSummary',
		fallbackTitle: '전적 요약',
		compatibleHostKinds: ['me-panel', 'custom-board'],
		singletonScope: 'workspace',
		minWidthPx: 150,
		minHeightPx: 56,
		defaultColSpan: 7,
		defaultRowSpan: 2,
		createDefaultState: (): JsonObject => ({ showWinRate: true }),
		sanitizeState: (raw: unknown): JsonObject => ({
			showWinRate:
				isPlainRecord(raw) && typeof raw.showWinRate === 'boolean'
					? raw.showWinRate
					: true,
		}),
	},
	'widget:mini-dict': {
		widgetType: 'widget:mini-dict',
		titleKey: 'Dictionary',
		fallbackTitle: '미니 사전',
		compatibleHostKinds: ['custom-board', 'me-panel'],
		singletonScope: 'per-panel',
		minWidthPx: 200,
		minHeightPx: 140,
		defaultColSpan: 6,
		defaultRowSpan: 4,
		createDefaultState: (): JsonObject => ({ lastQuery: '', lang: 'ko' }),
		sanitizeState: (raw: unknown): JsonObject => ({
			lastQuery:
				isPlainRecord(raw) && typeof raw.lastQuery === 'string'
					? raw.lastQuery.slice(0, 100)
					: '',
			lang: isPlainRecord(raw) && raw.lang === 'en' ? 'en' : 'ko',
		}),
	},
	'widget:wordbook-memo': {
		widgetType: 'widget:wordbook-memo',
		titleKey: 'WordbookMemo',
		fallbackTitle: '단어 메모장',
		compatibleHostKinds: ['custom-board', 'me-panel'],
		singletonScope: 'none',
		minWidthPx: 180,
		minHeightPx: 120,
		defaultColSpan: 6,
		defaultRowSpan: 4,
		createDefaultState: (): JsonObject => ({ title: '메모', content: '' }),
		sanitizeState: (raw: unknown): JsonObject => ({
			title:
				isPlainRecord(raw) && typeof raw.title === 'string'
					? raw.title.slice(0, 60)
					: '메모',
			content:
				isPlainRecord(raw) && typeof raw.content === 'string'
					? raw.content.slice(0, 4000)
					: '',
		}),
	},
	'widget:ping-monitor': {
		widgetType: 'widget:ping-monitor',
		titleKey: 'PingMonitor',
		fallbackTitle: '핑 모니터',
		compatibleHostKinds: ['custom-board', 'me-panel'],
		singletonScope: 'per-panel',
		minWidthPx: 160,
		minHeightPx: 84,
		defaultColSpan: 6,
		defaultRowSpan: 3,
		createDefaultState: (): JsonObject => ({ historyLength: 30 }),
		sanitizeState: (raw: unknown): JsonObject => {
			const len =
				isPlainRecord(raw) &&
				typeof raw.historyLength === 'number' &&
				Number.isFinite(raw.historyLength)
					? Math.round(raw.historyLength)
					: 30;
			return { historyLength: Math.max(10, Math.min(120, len)) };
		},
	},
	'widget:session-tracker': {
		widgetType: 'widget:session-tracker',
		titleKey: 'SessionTracker',
		fallbackTitle: '세션 전적 트래커',
		compatibleHostKinds: ['custom-board', 'me-panel'],
		singletonScope: 'per-panel',
		minWidthPx: 200,
		minHeightPx: 120,
		defaultColSpan: 6,
		defaultRowSpan: 4,
		createDefaultState: (): JsonObject => ({ showElapsed: true }),
		sanitizeState: (raw: unknown): JsonObject => ({
			showElapsed:
				isPlainRecord(raw) && typeof raw.showElapsed === 'boolean'
					? raw.showElapsed
					: true,
		}),
	},
	'widget:quick-macro': {
		widgetType: 'widget:quick-macro',
		titleKey: 'QuickMacro',
		fallbackTitle: '빠른 매크로 패드',
		compatibleHostKinds: ['custom-board', 'me-panel'],
		singletonScope: 'none',
		minWidthPx: 200,
		minHeightPx: 130,
		defaultColSpan: 6,
		defaultRowSpan: 4,
		createDefaultState: (): JsonObject => ({
			autoSend: false,
			macros: [
				{ id: 'm1', label: '인사', text: '안녕하세요! 잘 부탁드립니다 :)' },
				{ id: 'm2', label: '수고', text: '수고하셨습니다!' },
				{ id: 'm3', label: '레디', text: '준비 완료했습니다!' },
			],
		}),
		sanitizeState: (raw: unknown): JsonObject => {
			const autoSend =
				isPlainRecord(raw) && typeof raw.autoSend === 'boolean' ? raw.autoSend : false;
			const rawList = isPlainRecord(raw) && Array.isArray(raw.macros) ? raw.macros : [];
			const macros: JsonObject[] = [];
			for (let i = 0; i < rawList.length && macros.length < 16; i++) {
				const entry = rawList[i];
				if (!isPlainRecord(entry)) continue;
				const label =
					typeof entry.label === 'string' && entry.label.trim().length > 0
						? entry.label.trim().slice(0, 20)
						: `매크로 ${macros.length + 1}`;
				const text =
					typeof entry.text === 'string' ? entry.text.slice(0, 200) : '';
				if (!text) continue;
				const id =
					typeof entry.id === 'string' && entry.id.length > 0
						? entry.id.slice(0, 32)
						: `m_${i + 1}`;
				macros.push({ id, label, text });
			}
			return { autoSend, macros };
		},
	},
	'widget:timer': {
		widgetType: 'widget:timer',
		titleKey: 'Timer',
		fallbackTitle: '타이머 / 스톱워치',
		compatibleHostKinds: ['custom-board', 'me-panel'],
		singletonScope: 'none',
		minWidthPx: 180,
		minHeightPx: 120,
		defaultColSpan: 6,
		defaultRowSpan: 4,
		createDefaultState: (): JsonObject => ({
			mode: 'countdown',
			presetSeconds: 60,
		}),
		sanitizeState: (raw: unknown): JsonObject => {
			const mode =
				isPlainRecord(raw) && raw.mode === 'stopwatch' ? 'stopwatch' : 'countdown';
			const rawSec =
				isPlainRecord(raw) &&
				typeof raw.presetSeconds === 'number' &&
				Number.isFinite(raw.presetSeconds)
					? Math.round(raw.presetSeconds)
					: 60;
			return {
				mode,
				presetSeconds: Math.max(5, Math.min(3600, rawSec)),
			};
		},
	},
	'widget:system-log': {
		widgetType: 'widget:system-log',
		titleKey: 'SystemLog',
		fallbackTitle: '시스템 알림 로그',
		compatibleHostKinds: ['custom-board', 'me-panel'],
		singletonScope: 'per-panel',
		minWidthPx: 200,
		minHeightPx: 130,
		defaultColSpan: 6,
		defaultRowSpan: 4,
		createDefaultState: (): JsonObject => ({ maxEntries: 50 }),
		sanitizeState: (raw: unknown): JsonObject => {
			const rawMax =
				isPlainRecord(raw) &&
				typeof raw.maxEntries === 'number' &&
				Number.isFinite(raw.maxEntries)
					? Math.round(raw.maxEntries)
					: 50;
			return { maxEntries: Math.max(10, Math.min(200, rawMax)) };
		},
	},
};

export function isRegisteredWidgetType(value: unknown): value is WidgetTypeId {
	return (
		typeof value === 'string' &&
		Object.prototype.hasOwnProperty.call(GLOBAL_WIDGET_REGISTRY, value)
	);
}
