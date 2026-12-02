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

import Const = require('../../const');
import Lizard = require('../../sub/lizard');

let DB: any;
let DIC: any;
let ROOM: any;

export const init = function (_DB: any, _DIC: any, _ROOM: any) {
	DB = _DB;
	DIC = _DIC;
	ROOM = _ROOM;
};
export const getTitle = function (this: any) {
	const R = new Lizard.Tail();
	const my = this;

	return R;
};
export const roundReady = function (this: any) {
	const my = this;

};
export const turnStart = function (this: any) {
	const my = this;

};
export const turnEnd = function (this: any) {
	const my = this;

};
export const submit = function (this: any, client: any, text: string, data: any) {
	const my = this;

};
export const getScore = function (this: any, text: string, delay: number) {
	const my = this;



	return 0;
};