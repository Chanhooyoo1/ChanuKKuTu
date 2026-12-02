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

import { libPath } from './paths';
const GLOBAL: Record<string, any> = require(libPath('sub/global.json'));
import { DB as MainDB } from '../Web/db';
import * as JLog from './jjlog';
var Language = {
	'ko_KR': require(libPath("Web/lang/ko_KR.json")),
};


for (let lang in Language) updateThemes(lang);

function updateThemes(lang) {
	Language[lang].themes = {};
	for (let j in Language[lang].kkutu)
		if (j.includes("theme_"))
			Language[lang].themes[j] = Language[lang].kkutu[j];
}
function updateLanguage() {
	var i, src;

	for (i in Language) {
		src = libPath("Web/lang", `${i}.json`);

		delete require.cache[require.resolve(src)];
		Language[i] = require(src);

		updateThemes(i);
	}
	MainDB.kkutu_shop_desc.refreshLanguage(Language);
}
function getLanguage(locale, page, shop) {
	var i;
	var L = Object.prototype.hasOwnProperty.call(Language, locale) ? Language[locale] : (Language['ko_KR'] || {});
	var R = {};

	for (i in L.GLOBAL) R[i] = L.GLOBAL[i];
	if (shop) for (i in L.SHOP) R[i] = L.SHOP[i];
	if (Object.prototype.hasOwnProperty.call(L, page)) {
		for (i in L[page]) R[i] = L[page][i];
	}
	if (page == "help") Object.assign(R, L.themes);
	if (R['title']) R['title'] = `[${process.env['KKT_SV_NAME']}] ${R['title']}`;

	return R;
}
export function page(req: any, res: any, file: string, data?: any) {
	if (data == undefined) data = {};
	if (!req.session.createdAt) {
		req.session.createdAt = new Date();
	}
	var addr = req.ip || "";
	var sid = req.sessionID || "";

	data.published = global.isPublic;
	data.lang = req.query.locale || "ko_KR";
	if (!Object.prototype.hasOwnProperty.call(Language, data.lang)) data.lang = "ko_KR";
	// URL ...?locale=en_US will show the page in English

	// if(exports.STATIC) data.static = exports.STATIC[data.lang];
	data.season = GLOBAL.SEASON;
	data.season_pre = GLOBAL.SEASON_PRE;

	data.locale = getLanguage(data.lang, data._page || file.split('_')[0], data._shop);
	data.session = req.session;
	if ((/mobile/i).test(req.get('user-agent')) || req.query.mob) {
		data.mobile = true;
		data.as_pc = true;
		data.page = file;
	} else {
		data.page = file;
	}

	if (data.page !== 'community') {
		var ua = req.get('user-agent') || '-';
		JLog.log(`${addr.slice(7)}@${sid.slice(0, 10)} ${data.page}, ${JSON.stringify(req.params)}, UA:"${ua}"`);
	}
	res.render(data.page, data, function (err, html) {
		if (err) {
			JLog.error(`페이지 렌더링 오류 (${data.page}): ${err.toString()}`);
			res.status(404).send("Page Not Found");
		} else {
			res.send(html);
		}
	});
}
export const MOBILE_AVAILABLE: string[] = [];
export const setMobileAvailable = (list: string[]): void => {
	MOBILE_AVAILABLE.splice(0, MOBILE_AVAILABLE.length, ...list);
};

export const init = function (Server: any, shop?: boolean) {
	Server.get("/language/:page/:lang", function (req, res) {
		var page = String(req.params.page || "").replace(/_/g, "/");
		var lang = String(req.params.lang || "ko_KR");

		if (page.substr(0, 2) == "m/") page = page.slice(2);
		if (page == "portal") page = "kkutu";
		res.setHeader("Content-Type", "application/javascript; charset=utf-8");
		res.send("window.L = " + JSON.stringify(getLanguage(lang, page, shop)) + ";");
	});
	Server.get("/language/flush", function (req, res) {
		if (global.isPublic && (!req.session || !req.session.admin)) {
			return res.sendStatus(403);
		}
		updateLanguage();
		res.sendStatus(200);
	});
};
