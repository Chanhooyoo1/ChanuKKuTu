<template>
	<div class="server-list-box">
		<h3 class="server-list-title">
			<a
				id="server-refresh"
				aria-label="서버 목록 새로고침"
				role="button"
				tabindex="0"
				@click.prevent="store.triggerRefresh()"
			>
				<i class="fa fa-refresh" :class="{ 'fa-spin': store.isRefreshing }"></i>
				<div class="expl" style="width: initial;">{{ t('serverRefresh') }}</div>
			</a>
			<label>{{ t('serverList') }}</label>
			<label id="server-total" v-if="store.hasLoaded">
				&nbsp;{{ t('TOTAL') }} {{ store.totalPlayers }}{{ t('MN') }}
			</label>
		</h3>
		<div id="server-list">
			<div
				v-for="srv in store.servers"
				:key="srv.index"
				class="server"
				:id="'server-' + srv.index"
				@click="enterServer(srv)"
			>
				<div class="server-status" :class="'ss-' + srv.status"></div>
				<div class="server-name" v-html="srv.name"></div>
				<div class="server-people graph">
					<div class="graph-bar" :style="{ width: srv.percent + '%' }"></div>
					<label>{{ srv.peopleText }}</label>
				</div>
				<div class="server-enter">
					{{ srv.status !== 'x' ? t('serverEnter') : '-' }}
				</div>
			</div>
		</div>
		<button
			id="unified-server-button"
			type="button"
			:disabled="store.unifiedStatus !== 'online'"
			aria-live="polite"
			@click="enterUnifiedServer"
		>
			{{ unifiedButtonText }}
		</button>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue';
import { usePortalStore, type ServerEntry } from '../../stores/portalStore';
import { useI18n } from '../../composables/useI18n';

const store = usePortalStore();
const { t } = useI18n();

let serverInterval: number | undefined;
let unifiedInterval: number | undefined;

const unifiedButtonText = computed(() => {
	switch (store.unifiedStatus) {
		case 'checking':
			return '공용 서버 · 확인 중';
		case 'offline':
			return '공용 서버 · 오프라인';
		case 'error':
			return '공용 서버 · 연결 확인 실패';
		case 'full':
			return `공용 서버 · ${store.unifiedCount}/${store.unifiedMax}명 · 만원`;
		case 'online':
			return `공용 서버 · ${store.unifiedCount}/${store.unifiedMax}명 · 접속`;
	}
});

function enterServer(srv: ServerEntry) {
	if (srv.status !== 'x') {
		location.href = `/?server=${srv.index}`;
	}
}

function enterUnifiedServer() {
	if (store.unifiedStatus === 'online') {
		window.location.href = '/connect/login';
	}
}

function onVisibilityOrOnline() {
	if (!document.hidden) {
		store.fetchServers();
		store.checkUnifiedServer();
	}
}

onMounted(async () => {
	const bg = document.getElementById('Background');
	if (bg) {
		bg.setAttribute('src', '');
		bg.classList.add('jt-image');
		bg.style.backgroundImage = 'url(/img/kkutu/gamebg.png)';
		bg.style.backgroundSize = '200px 200px';
	}

	const startBtn = document.getElementById('game-start') as HTMLButtonElement | null;
	if (startBtn) {
		startBtn.disabled = true;
		startBtn.onclick = () => store.quickStart();
	}

	await Promise.allSettled([store.fetchServers(), store.checkUnifiedServer()]);

	if (startBtn) {
		startBtn.disabled = false;
	}

	if (typeof (globalThis as any).expl === 'function') {
		(globalThis as any).expl();
	}

	serverInterval = window.setInterval(() => {
		store.triggerRefresh(true);
	}, 60000);

	unifiedInterval = window.setInterval(() => {
		if (!document.hidden) {
			store.checkUnifiedServer();
		}
	}, 15000);

	document.addEventListener('visibilitychange', onVisibilityOrOnline);
	window.addEventListener('online', onVisibilityOrOnline);
});

onUnmounted(() => {
	if (serverInterval) window.clearInterval(serverInterval);
	if (unifiedInterval) window.clearInterval(unifiedInterval);
	document.removeEventListener('visibilitychange', onVisibilityOrOnline);
	window.removeEventListener('online', onVisibilityOrOnline);
});
</script>
