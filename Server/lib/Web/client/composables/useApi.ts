export async function apiGet<T = any>(url: string): Promise<T> {
	const jq = (globalThis as any).jQuery || (globalThis as any).$;
	if (jq && typeof jq.get === 'function') {
		return new Promise<T>((resolve, reject) => {
			jq.get(url)
				.done((res: T) => resolve(res))
				.fail((err: any) => reject(err));
		});
	}
	const res = await fetch(url);
	return res.json();
}

export async function apiPost<T = any>(
	url: string,
	data?: Record<string, any>
): Promise<T> {
	const jq = (globalThis as any).jQuery || (globalThis as any).$;
	if (jq && typeof jq.post === 'function') {
		return new Promise<T>((resolve, reject) => {
			jq.post(url, data || {})
				.done((res: T) => resolve(res))
				.fail((err: any) => reject(err));
		});
	}
	const body = new URLSearchParams(data || {});
	const res = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
		body: body.toString(),
	});
	return res.json();
}
