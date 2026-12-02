<template>
	<BaseDialog id="LeaderboardDiag" :width="300" :height="450" :title="t('leaderboard')" @open="loadPage(0)">
		<div class="dialog-bar" style="height: 350px;">
			<table id="ranking" style="text-align: center;">
				<thead style="font-weight: bold; background-color: #DDDDDD;">
					<tr>
						<td width="30">순위</td>
						<td width="55">{{ t('LEVEL') }}</td>
						<td width="115">{{ t('nickname') }}</td>
						<td width="100">{{ t('recordScore') }}</td>
					</tr>
				</thead>
				<tbody>
					<tr
						v-for="row in rows"
						:key="row.id"
						:id="'ranking-' + row.id"
						:class="['ranking-' + (row.rank + 1), { 'ranking-me': row.isMe }]"
					>
						<td>{{ row.rank + 1 }}</td>
						<td>
							<div class="ranking-image" :style="row.levelStyle"></div>
							<label style="padding-top: 2px;">{{ row.level }}</label>
						</td>
						<td>{{ row.name }}</td>
						<td>{{ row.scoreText }}</td>
					</tr>
				</tbody>
			</table>
		</div>
		<div class="dialog-bar">
			<h4 id="lb-page" style="width: 100%;">{{ t('page') }} {{ currentPage }}</h4>
		</div>
		<div class="dialog-bar tail-button">
			<button
				id="lb-next"
				style="margin-right: 6px;"
				:disabled="loading || rows.length < 15"
				@click="loadPage(pageIndex + 1)"
			>
				{{ t('nextPage') }}
			</button>
			<button id="lb-me" :disabled="loading || isGuest" @click="loadMe">
				{{ t('myRank') }}
			</button>
			<button id="lb-prev" :disabled="loading || currentPage <= 1" @click="loadPage(pageIndex - 1)">
				{{ t('prevPage') }}
			</button>
		</div>
	</BaseDialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import BaseDialog from '../common/BaseDialog.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const pageIndex = ref<number>(0);
const currentPage = ref<number>(1);
const rawRows = ref<any[]>([]);
const loading = ref<boolean>(false);

const isGuest = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	return Boolean(leg.$data?.guest);
});

const rows = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const users = $data.users || {};

	return rawRows.value.map((item) => {
		const u = users[item.id];
		let name = '';
		if (u && u.profile) name = u.profile.title || u.profile.name;
		else if (item.nickname) name = item.nickname;
		else name = t('hidden');

		const score = Number(item.score) || 0;
		const lv = leg.getLevel ? leg.getLevel(score) : 1;
		const lvIdx = lv - 1;
		const lX = (lvIdx % 25) * -100;
		const lY = Math.floor(lvIdx * 0.04) * -100;

		return {
			id: item.id,
			rank: item.rank,
			name,
			score,
			scoreText: leg.commify ? leg.commify(score) : String(score),
			level: lv,
			isMe: item.id === $data.id,
			levelStyle: {
				float: 'left',
				backgroundImage: "url('/img/kkutu/newlv.png')",
				backgroundPosition: `${lX}% ${lY}%`,
				backgroundSize: '2560%',
			},
		};
	});
});

function applyData(data: any) {
	if (!data || !Array.isArray(data.data)) return;
	rawRows.value = data.data;
	const fr = data.data[0] ? data.data[0].rank : 0;
	const pg = (data.page || Math.floor(fr / 20)) + 1;
	currentPage.value = pg;
	pageIndex.value = pg - 1;
}

async function loadPage(p: number) {
	loading.value = true;
	try {
		const res = await fetch(`/ranking?p=${p}`);
		const data = await res.json();
		applyData(data);
	} finally {
		loading.value = false;
	}
}

async function loadMe() {
	const leg = store.getLegacy();
	const myId = leg.$data?.id;
	if (!myId) return;
	loading.value = true;
	try {
		const res = await fetch(`/ranking?id=${encodeURIComponent(myId)}`);
		const data = await res.json();
		applyData(data);
	} finally {
		loading.value = false;
	}
}
</script>
