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

import { DB as MainDB } from '../db';
import * as JLog from '../../sub/jjlog';
import Const = require('../../const');
const obtain = Const.obtainBoxItem;
const consume = Const.consumeBoxItem;

export const run = function (Server, page) {

	Server.post("/consume/:id", function (req, res) {
		if (!req.session.profile) return res.json({ error: 400 });
		var uid = req.session.profile.id;
		var gid = req.params.id;
		var isDyn = gid.charAt(0) == '$';

		MainDB.users.findOne(['_id', uid]).on(function ($user) {
			if (!$user) return res.json({ error: 400 });
			if (!$user.box) return res.json({ error: 400 });
			if (!$user.lastLogin) $user.lastLogin = new Date().getTime();
			var q = $user.box[gid];
			var output;
			var now = Date.now() * 0.001;

			if (!q || (q.value !== undefined && q.value <= 0) || (q.expire && q.expire < now)) return res.json({ error: 430 });
			MainDB.kkutu_shop.findOne(['_id', isDyn ? gid.slice(0, 4) : gid]).limit(['cost', true]).on(function ($item) {
				if (!$item) return res.json({ error: 430 });
				consume($user, gid, 1);
				output = useItem($user, $item, gid);
				MainDB.users.update(['_id', uid]).set(
					['box', $user.box],
					['kkutu', $user.kkutu],
					['lastLogin', $user.lastLogin]
				).on(function ($res) {
					if (output.exp && $user.kkutu && !isNaN($user.kkutu.score) && MainDB.redis && MainDB.redis.putGlobal) {
						MainDB.redis.putGlobal(uid, $user.kkutu.score);
					}
					output.result = 200;
					output.box = $user.box;
					output.data = $user.kkutu;
					res.send(output);
				});
			});
		});
	});

};
function useItem($user, $item, gid) {
	var R: any = { gain: [] };

	switch ($item._id) {
		case 'boxB2':
			got(pick(['b2_fire', 'b2_metal']), 1, 604800);
			break;
		case 'boxB3':
			got(pick(['b3_do', 'b3_hwa', 'b3_pok']), 1, 604800);
			break;
		case 'boxB4':
			got(pick(['b4_bb', 'b4_hongsi', 'b4_mint']), 1, 604800);
			break;
		case 'dictPage':
			if (!$user.kkutu) $user.kkutu = { score: 0 };
			R.exp = Math.round(Math.sqrt(1 + 2 * ($user.kkutu.score || 0)));
			$user.kkutu.score = ($user.kkutu.score || 0) + R.exp;
			break;
		default:
			JLog.warn(`취급되지 않는 소비 유형: ${$item._id}`);
	}
	function got(key, value, term) {
		obtain($user, key, value, term);
		R.gain.push({ key: key, value: value });
	}
	function pick(arr) {
		return arr[Math.floor(Math.random() * arr.length)];
	}
	return R;
}