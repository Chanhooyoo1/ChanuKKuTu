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

import "colors";

// colors 버전에 따라 String 확장 타입이 없을 수 있어 직접 선언한다.
declare global {
	interface String {
		cyan: string;
		green: string;
		yellow: string;
		black: string;
		bgYellow: string;
		bgRed: string;
	}
}

const pad = (n: number): string => (n < 10 ? "0" + n : n.toString());

function callLog(text: string): void {
	const date = new Date();
	const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
	console.log(`[${stamp}] ${text}`);
}

export const log = (text: string): void => callLog(text);
export const info = (text: string): void => callLog(text.cyan);
export const success = (text: string): void => callLog(text.green);
export const alert = (text: string): void => callLog(text.yellow);
export const warn = (text: string): void => callLog(text.black.bgYellow);
export const error = (text: string): void => callLog(text.bgRed);
