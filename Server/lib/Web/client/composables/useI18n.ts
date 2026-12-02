export function useI18n() {
	function t(key: string, ...args: any[]): string {
		const lang = (globalThis as any).L || {};
		let res = lang[key] != null ? String(lang[key]) : `(L#${key})`;
		for (let i = 0; i < args.length; i++) {
			res = res.replace(new RegExp(`\\{V${i + 1}\\}`, 'g'), String(args[i]));
		}
		return res.replace(/FA\{([^}]+)\}/g, (_m, icon) => `<i class='fa fa-${icon}'></i>`);
	}

	return { t, L: (globalThis as any).L || {} };
}
