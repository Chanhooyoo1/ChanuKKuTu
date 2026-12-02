export interface InitMeta {
	CATEGORIES: string[];
	GROUPS: Record<string, string[]>;
	KO_THEME: string[];
	KO_INJEONG: string[];
	EN_THEME: string[];
	EN_INJEONG: string[];
	IJP_EXCEPT: string[];
	SPEEDQUIZ_TOPIC: string[];
}

let cachedMeta: InitMeta | null = null;

export function getInitMeta(): InitMeta {
	if (cachedMeta) return cachedMeta;
	const el = document.getElementById('INIT_META');
	if (el && el.textContent) {
		try {
			cachedMeta = JSON.parse(el.textContent);
			return cachedMeta!;
		} catch (_e) {}
	}
	return {
		CATEGORIES: [],
		GROUPS: {},
		KO_THEME: [],
		KO_INJEONG: [],
		EN_THEME: [],
		EN_INJEONG: [],
		IJP_EXCEPT: [],
		SPEEDQUIZ_TOPIC: [],
	};
}
