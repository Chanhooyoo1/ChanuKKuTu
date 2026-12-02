import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export interface ServerEntry {
	index: number;
	name: string;
	count: number | null;
	status: 'x' | 'o' | 'p' | 'q';
	percent: number;
	peopleText: string;
}

export const usePortalStore = defineStore('portal', () => {
	const limit = 50;
	const rawList = ref<(number | null)[]>([]);
	const isRefreshing = ref(false);
	const hasLoaded = ref(false);

	const unifiedStatus = ref<'checking' | 'online' | 'full' | 'offline' | 'error'>('checking');
	const unifiedCount = ref(0);
	const unifiedMax = ref(0);
	const unifiedBusy = ref(false);

	const totalPlayers = computed(() =>
		rawList.value.reduce<number>((acc, v) => acc + (v || 0), 0)
	);

	const servers = computed<ServerEntry[]>(() => {
		const L = (globalThis as any).L || {};
		return rawList.value.map((v, i) => {
			let status: 'x' | 'o' | 'p' | 'q' = v === null ? 'x' : 'o';
			const peopleText = status === 'x' ? '-' : `${v} / ${limit}`;
			const percent = v ? (v / limit) * 100 : 0;
			if (status === 'o') {
				if (percent >= 99) status = 'q';
				else if (percent >= 90) status = 'p';
			}
			return {
				index: i,
				name: L[`server_${i}`] || `Server ${i}`,
				count: v,
				status,
				percent,
				peopleText,
			};
		});
	});

	async function fetchServers() {
		const controller = new AbortController();
		const timer = window.setTimeout(() => controller.abort(), 8000);
		try {
			const res = await fetch('/servers', {
				headers: { 'Cache-Control': 'no-cache' },
				signal: controller.signal,
			});
			if (!res.ok) throw new Error('Failed to load servers');
			const data = await res.json();
			rawList.value = Array.isArray(data.list) ? data.list : [];
			hasLoaded.value = true;
		} catch (_err) {
			// Keep existing server list on transient errors
		} finally {
			window.clearTimeout(timer);
			isRefreshing.value = false;
		}
	}

	async function checkUnifiedServer() {
		if (unifiedBusy.value) return;
		unifiedBusy.value = true;
		unifiedStatus.value = 'checking';
		try {
			const controller = new AbortController();
			const timer = window.setTimeout(() => controller.abort(), 8000);
			const res = await fetch('/connect/status', {
				headers: { 'Cache-Control': 'no-cache' },
				signal: controller.signal,
			});
			window.clearTimeout(timer);
			if (!res.ok) throw new Error('Status unavailable');
			const data = await res.json();
			const count = Number(data.count);
			const max = Number(data.max);
			if (data.online !== true) {
				unifiedStatus.value = 'offline';
				return;
			}
			if (!Number.isFinite(count) || !Number.isFinite(max) || count < 0 || max < 1) {
				throw new Error('Invalid server status');
			}
			unifiedCount.value = count;
			unifiedMax.value = max;
			unifiedStatus.value = count >= max ? 'full' : 'online';
		} catch (_err) {
			unifiedStatus.value = 'error';
		} finally {
			unifiedBusy.value = false;
		}
	}

	function triggerRefresh(silent?: boolean) {
		const L = (globalThis as any).L || {};
		if (isRefreshing.value) {
			if (!silent) alert(L['serverWait']);
			return;
		}
		isRefreshing.value = true;
		checkUnifiedServer();
		window.setTimeout(() => {
			fetchServers();
		}, 1000);
	}

	function quickStart() {
		const L = (globalThis as any).L || {};
		const accountEl = document.getElementById('account-info');
		const isGuest = accountEl ? accountEl.innerHTML === L['LOGIN'] : false;

		for (let i = 0.9; i < 1; i += 0.01) {
			for (let j = 0; j < rawList.value.length; j++) {
				if (j === 0 && !isGuest) continue;
				const count = rawList.value[j];
				if (count !== null && count < i * limit) {
					location.href = `/?server=${j}`;
					return;
				}
			}
		}
		alert(L['error_full']);
	}

	return {
		limit,
		rawList,
		isRefreshing,
		hasLoaded,
		unifiedStatus,
		unifiedCount,
		unifiedMax,
		totalPlayers,
		servers,
		fetchServers,
		checkUnifiedServer,
		triggerRefresh,
		quickStart,
	};
});
