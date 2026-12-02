import { computed, type ComputedRef } from 'vue';
import { useDialogStore } from '../stores/dialogStore';
import { useI18n } from './useI18n';

export interface MeProfileViewModel {
	equip: Record<string, string>;
	name: string;
	level: number;
	levelStyle: Record<string, string>;
	recordText: string;
	pingText: string;
	okgPercent: number;
	okgText: string;
	gaugePercent: number;
	gaugeText: string;
	gaugeExpl: string;
	score: number;
	goal: number;
	money: number;
	totalWins: number;
}

export function useMeProfileData(): {
	me: ComputedRef<MeProfileViewModel>;
	openMyProfile: () => void;
} {
	const store = useDialogStore();
	const { t } = useI18n();

	const me = computed<MeProfileViewModel>((): MeProfileViewModel => {
		void store.dataVersion;
		const leg = store.getLegacy();
		const $data = leg.$data || {};
		const EXP: number[] = leg.EXP || [];
		const commify: (v: number | string) => string =
			typeof leg.commify === 'function' ? leg.commify : (v) => String(v);
		const prettyTime: (v: number) => string =
			typeof leg.prettyTime === 'function' ? leg.prettyTime : (v) => `${v}`;
		const my = ($data.users && $data.users[$data.id]) || null;

		if (!my || !my.data) {
			return {
				equip: {},
				name: '',
				level: 1,
				levelStyle: {},
				recordText: '',
				pingText: '',
				okgPercent: 0,
				okgText: '',
				gaugePercent: 0,
				gaugeText: '',
				gaugeExpl: '',
				score: 0,
				goal: 1,
				money: 0,
				totalWins: 0,
			};
		}

		const score = Number(my.data.score) || 0;
		const lv: number = typeof leg.getLevel === 'function' ? leg.getLevel(score) : 1;
		const prev = EXP[lv - 2] || 0;
		const goal = EXP[lv - 1] || 1;
		const lvIdx = lv - 1;
		const lX = (lvIdx % 25) * -100;
		const lY = Math.floor(lvIdx * 0.04) * -100;

		let gw = 0;
		const record = my.data.record || {};
		for (const k of Object.keys(record)) {
			gw += Number(record[k]?.[1]) || 0;
		}

		const span = goal - prev;
		const remainExp = Math.max(0, goal - score);
		const expPercent = span > 0 && Number.isFinite(span) ? ((score - prev) / span) * 100 : 100;
		const clampedExpPercent = Number.isFinite(expPercent)
			? Math.max(0, Math.min(100, expPercent))
			: 100;
		const remainText = Number.isFinite(remainExp) ? commify(Math.round(remainExp)) : 'MAX';
		const percentText = `${clampedExpPercent.toFixed(1)}%`;

		const buffMap: Record<string, number> = {};
		const shop = $data.shop || {};
		const equipMap: Record<string, string> = my.equip || {};
		for (const part of Object.keys(equipMap)) {
			const itemId = equipMap[part];
			const item = shop[itemId];
			if (item && item.options) {
				for (const opt of Object.keys(item.options)) {
					if (opt === 'gif') continue;
					buffMap[opt] = (buffMap[opt] || 0) + Number(item.options[opt] || 0);
				}
			}
		}

		let buffText = '';
		for (const opt of Object.keys(buffMap)) {
			const k = opt.charAt(0);
			let txt: string | number = buffMap[opt];
			if (k === 'g') txt = `+${(Number(txt) * 100).toFixed(1)}%p`;
			else if (k === 'h') txt = `+${txt}`;
			buffText += `${t('OPTS_' + opt)}: ${txt}<br>`;
		}

		let fullText = `현재 레벨: ${lv}<br>다음 레벨업까지: ${remainText}<br>현재 경험치: ${percentText}`;
		if (buffText) fullText += `<br><br>${buffText}`;

		const playTime = Number($data._playTime) || 0;
		const money = Number(my.money) || 0;

		return {
			equip: equipMap,
			name: typeof leg.getDisplayName === 'function' ? leg.getDisplayName(my) : my.nickname || '',
			level: lv,
			levelStyle: {
				float: 'left',
				backgroundImage: "url('/img/kkutu/newlv.png')",
				backgroundPosition: `${lX}% ${lY}%`,
				backgroundSize: '2560%',
			},
			recordText: `${t('globalWin')} ${gw}${t('W')}`,
			pingText: `${commify(money)}${t('ping')}`,
			okgPercent: (playTime % 600000) / 6000,
			okgText: prettyTime(playTime),
			gaugePercent: clampedExpPercent,
			gaugeText: `${commify(score)} / ${commify(goal)}`,
			gaugeExpl: fullText,
			score,
			goal,
			money,
			totalWins: gw,
		};
	});

	function openMyProfile(): void {
		const leg = store.getLegacy();
		if (leg.$data?.id) {
			store.openProfile(leg.$data.id);
		}
	}

	return {
		me,
		openMyProfile,
	};
}
