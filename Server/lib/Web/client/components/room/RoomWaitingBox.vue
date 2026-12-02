<template>
	<div class="RoomBox Product" :style="{ display: visible ? 'grid' : 'none' }">
		<h5 class="product-title">
			<template v-if="room">
				<h5 class="room-head-number">[{{ room.practice ? t('practice') : room.id }}]</h5>
				<h5 class="room-head-title">{{ room.cleanTitle }}</h5>
				<h5 class="room-head-mode">
					{{ room.optsSummary }}
					<div v-if="room.injpickExpl" class="expl" style="width: initial;">
						<h5>{{ room.injpickExpl }}</h5>
					</div>
					<div v-if="room.speedquizExpl" class="expl" style="width: initial;">
						<h5>{{ room.speedquizExpl }}</h5>
					</div>
				</h5>
				<h5 class="room-head-limit">{{ t('players') }} {{ room.players.length }} / {{ room.limit }}</h5>
				<h5 class="room-head-round">{{ t('rounds') }} {{ room.round }}</h5>
				<h5 class="room-head-time">{{ room.time }}{{ t('SECOND') }}</h5>
			</template>
		</h5>
		<div class="product-body">
			<div class="team-selector" :class="{ 'team-unable': teamUnable }">
				<div
					v-for="tm in teams"
					:key="tm.id"
					:id="'team-' + tm.id"
					class="team-button"
					:class="['team-' + tm.id, { 'team-chosen': !teamUnable && myTeam === tm.id }]"
					@click="selectTeam(tm.id)"
				>
					{{ tm.label }}
				</div>
			</div>
			<div class="room-users">
				<div
					v-for="p in players"
					:key="p.id"
					:id="'room-user-' + p.id"
					class="room-user"
					@click="openProfile(p.id)"
				>
					<MoremiAvatar :equip="p.equip" class="room-user-image" />
					<div class="room-user-stat">
						<div class="room-user-ready" :class="p.readyClass" v-html="p.readyText"></div>
						<div
							v-show="!p.isSpectate"
							class="room-user-team"
							:class="'team-' + p.team"
						>
							{{ p.teamLabel }}
						</div>
					</div>
					<div class="room-user-title">
						<div class="room-user-level" :style="p.levelStyle"></div>
						<div class="room-user-name" :class="p.addonClasses">{{ p.name }}</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, watch, nextTick } from 'vue';
import MoremiAvatar from '../common/MoremiAvatar.vue';
import { useDialogStore } from '../../stores/dialogStore';
import { useI18n } from '../../composables/useI18n';

const store = useDialogStore();
const { t } = useI18n();

const teams = computed(() => [
	{ id: 0, label: t('teamSolo') },
	{ id: 1, label: 'A' },
	{ id: 2, label: 'B' },
	{ id: 3, label: 'C' },
	{ id: 4, label: 'D' },
]);

const visible = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	if ($data._replay || $data.practicing) return false;
	return Boolean($data.place && $data.room && !$data.room.gaming && !$data.resulting);
});

const myUser = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	return ($data.users && $data.users[$data.id]) || null;
});

const teamUnable = computed(() => {
	const u = myUser.value;
	if (!u || !u.game) return false;
	return Boolean(u.game.ready || u.game.form === 'S');
});

const myTeam = computed(() => {
	const u = myUser.value;
	return (u && u.game && u.game.team) || 0;
});

function buildRoomOpts(rm: any, MODE: string[], OPTIONS: Record<string, any>) {
	const list: string[] = [t('mode' + MODE[rm.mode])];
	const opts = rm.opts || {};
	for (const i of Object.keys(OPTIONS)) {
		const name = OPTIONS[i].name;
		const k = String(name).toLowerCase();
		if (opts[k]) list.push(t('opt' + name));
	}
	if (MODE[rm.mode] === 'KPQ' && rm.pq) {
		if (rm.pq.order === 'correct') list.push('맞힌사람');
		else if (rm.pq.order === 'order') list.push('순서대로');
		else if (rm.pq.order === 'random') list.push('무작위로');

		if (rm.pq.wordlength === 'short') list.push('짧음');
		else if (rm.pq.wordlength === 'normal') list.push('보통');
		else if (rm.pq.wordlength === 'long') list.push('긺');
		else if (rm.pq.wordlength === 'random') list.push('랜덤');
	}
	if ((rm.mode === 0 || rm.mode === 15) && rm.rule) {
		const ruleMap: Record<string, string> = {
			sasa: '4-4',
			samsam: '3-3',
			sami: '3-2',
			ii: '2-2',
		};
		list.push(ruleMap[rm.rule] || rm.rule);
	}
	return list.join(' / ');
}

const room = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const rm = $data.room;
	if (!rm) return null;

	const MODE = leg.MODE || [];
	const RULE = leg.RULE || {};
	const OPTIONS = leg.OPTIONS || {};
	const rule = RULE[MODE[rm.mode]] || { opts: [] };

	let injpickExpl = '';
	if ((rule.opts || []).includes('ijp') && Array.isArray(rm.opts?.injpick)) {
		injpickExpl = rm.opts.injpick.map((item: string) => t('theme_' + item)).join(',');
	}
	let speedquizExpl = '';
	if ((rule.opts || []).includes('sqj') && Array.isArray(rm.opts?.speedquizpick)) {
		speedquizExpl = rm.opts.speedquizpick.map((item: string) => t('speedquiz_' + item)).join(',');
	}

	return {
		...rm,
		cleanTitle: leg.badWords ? leg.badWords(rm.title || '') : rm.title || '',
		optsSummary: buildRoomOpts(rm, MODE, OPTIONS),
		injpickExpl,
		speedquizExpl,
	};
});

function getAddonClasses(equip?: Record<string, any>) {
	if (!equip) return [];
	const cls: string[] = [];
	if (equip['NIK']) cls.push(`x-${equip['NIK']}`);
	if (equip['BDG'] === 'b1_gm') cls.push('x-gm');
	if (equip['BDG'] === 'b1_subgm') cls.push('x-subgm');
	return cls;
}

const players = computed(() => {
	void store.dataVersion;
	const leg = store.getLegacy();
	const $data = leg.$data || {};
	const rm = $data.room;
	if (!rm || !Array.isArray(rm.players)) return [];

	return rm.players
		.map((rawId: any) => {
			let o = ($data.users && $data.users[rawId]) || rawId;
			if (!o || !o.game) return null;
			if (o.robot) {
				o.profile = {
					title: `${t('aiLevel' + o.level)} ${t('robot')}`,
					image: '/img/kkutu/robot.png',
				};
				if ($data.robots) $data.robots[o.id] = o;
			}

			const prac = o.game.practice ? `/${t('stat_practice')}` : '';
			const isSpec = o.game.form === 'S';
			const specSuffix = isSpec ? `/${t('stat_spectate')}` : '';

			let readyClass = '';
			let readyText = '';
			if (o.id === rm.master) {
				readyClass = 'room-user-master';
				readyText = `${t('master')}${prac}${specSuffix}`;
			} else if (isSpec) {
				readyClass = 'room-user-spectate';
				readyText = `${t('stat_spectate')}${prac}`;
			} else if (o.game.ready || o.robot) {
				readyClass = 'room-user-readied';
				readyText = t('stat_ready');
			} else if (o.game.practice) {
				readyClass = 'room-user-practice';
				readyText = t('stat_practice');
			} else {
				readyText = t('stat_noready');
			}

			const score = o.data?.score || 0;
			const lv = (leg.getLevel ? leg.getLevel(score) : 1) - 1;
			const lX = (lv % 25) * -100;
			const lY = Math.floor(lv * 0.04) * -100;
			const team = o.game.team || 0;
			const teamObj = teams.value.find((tm) => tm.id === team) || teams.value[0];

			return {
				id: o.id,
				name: leg.getDisplayName ? leg.getDisplayName(o) : o.profile?.title || '',
				equip: o.equip || {},
				isSpectate: isSpec,
				readyClass,
				readyText,
				team,
				teamLabel: teamObj.label,
				addonClasses: getAddonClasses(o.equip),
				levelStyle: {
					float: 'left',
					backgroundImage: "url('/img/kkutu/newlv.png')",
					backgroundPosition: `${lX}% ${lY}%`,
					backgroundSize: '2560%',
				},
			};
		})
		.filter(Boolean) as any[];
});

function selectTeam(teamId: number) {
	if (teamUnable.value) return;
	const leg = store.getLegacy();
	if (leg.send) {
		leg.send('team', { value: String(teamId) });
	}
}

function openProfile(id: string) {
	store.openProfile(id);
}

watch(
	() => room.value,
	() => {
		nextTick(() => {
			if (typeof (globalThis as any).expl === 'function') {
				(globalThis as any).expl();
			}
		});
	}
);
</script>
