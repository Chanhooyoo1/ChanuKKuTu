/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */

export class Tail<T = any> implements PromiseLike<T> {
	returns: any;
	private callbacks: Array<{ cb: (data: T, i?: number) => any; i?: number }> = [];
	private resolved = false;
	private value: T | undefined = undefined;

	constructor(res?: any) {
		this.returns = res;
	}
	go = (data?: T): void => {
		this.value = data as T;
		this.resolved = true;
		while (this.callbacks.length > 0) {
			const item = this.callbacks.shift()!;
			item.cb(this.value, item.i);
		}
	};
	then = <TResult1 = T, TResult2 = never>(
		onfulfilled?: ((data: T, i?: number) => TResult1 | PromiseLike<TResult1>) | undefined | null,
		onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | number | undefined | null
	): any => {
		const idx = typeof onrejected === 'number' ? onrejected : undefined;
		if (!onfulfilled) return this;
		if (!this.resolved) {
			this.callbacks.push({ cb: onfulfilled, i: idx });
		} else {
			onfulfilled(this.value as T, idx);
		}
		return this;
	};
}

export function all(tails: Array<Tail | null | undefined>): Tail {
	const R = new Tail([]);
	let left = tails.length;

	if (left == 0) R.go(true);
	else for (const i in tails) {
		if (tails[i]) tails[i]!.then(onEnded, Number(i));
		else left--;
	}
	function onEnded(data: any, __i: number) {
		R.returns[__i] = data;
		if (--left == 0) R.go(R.returns);
	}

	return R;
}
