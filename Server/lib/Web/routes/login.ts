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
// const Ajae	 = require("../../sub/ajaejs").checkAjae;
import passport = require('passport');
import { libPath } from '../../sub/paths';
const GLOBAL: Record<string, any> = require(libPath('sub/global.json'));
const config: Record<string, any> = require(libPath('sub/auth.json'));
import path = require('path');

function process(req, accessToken, MainDB, $p, done) {
	$p.token = accessToken || 'oauth';
	$p.guest = false;

	const now = Date.now();
	MainDB.users.findOne(['_id', $p.id]).on(($body) => {
		const resolvedName = ($body && $body.nickname) ? $body.nickname : ($p.title || $p.name || $p.id);
		$p.nickname = $p.title = $p.name = resolvedName;
		MainDB.users.update(['_id', $p.id]).set(['lastLogin', now]).on();
		done(null, $p);
	});
}

function finalizeLoginSession(req, res, profile) {
	const now = Date.now();
	profile.sid = req.sessionID;
	profile.guest = false;
	req.session.admin = GLOBAL.ADMIN.includes(profile.id);
	req.session.authType = profile.authType;
	req.session.profile = profile;
	req.session.createdAt = now;

	MainDB.session.upsert(['_id', req.sessionID]).set({
		'profile': profile,
		'createdAt': now
	}).on(() => {
		req.session.save((saveErr) => {
			if (saveErr) {
				JLog.error(`세션 저장 오류: ${saveErr.message || saveErr}`);
			}
			res.redirect('/');
		});
	});
}

export const run = (Server, page) => {
	//passport configure
	passport.serializeUser((user, done) => {
		done(null, user);
	});

	passport.deserializeUser((obj, done) => {
		done(null, obj);
	});

	const strategyList = {};

	for (let i in config) {
		try {
			let auth = require(path.resolve(__dirname, '..', 'auth', 'auth_' + i + '.js'))
			Server.get('/login/' + auth.config.vendor, passport.authenticate(auth.config.vendor))
			Server.get('/login/' + auth.config.vendor + '/callback', (req, res, next) => {
				passport.authenticate(auth.config.vendor, (err, user) => {
					if (err || !user) {
						if (err) JLog.error(`OAuth ${auth.config.vendor} 인증 오류: ${err.message || err}`);
						return res.redirect('/loginfail');
					}
					req.logIn(user, (loginErr) => {
						if (loginErr) {
							JLog.error(`OAuth ${auth.config.vendor} 세션 로그인 오류: ${loginErr.message || loginErr}`);
							return res.redirect('/loginfail');
						}
						finalizeLoginSession(req, res, user);
					});
				})(req, res, next);
			})
			passport.use(new auth.config.strategy(auth.strategyConfig, auth.strategy(process, MainDB /*, Ajae */)));
			strategyList[auth.config.vendor] = {
				vendor: auth.config.vendor,
				displayName: auth.config.displayName,
				color: auth.config.color,
				fontColor: auth.config.fontColor
			};

			JLog.info(`OAuth ${i}가 성공적으로 로드되었습니다.`)
		} catch (error) {
			JLog.error(`OAuth ${i}가 로드되지 않았습니다.`)
			JLog.error(error.message)
		}
	}

	Server.get("/login", (req, res) => {
		if (global.isPublic) {
			page(req, res, "login", { '_id': req.sessionID, 'text': req.query.desc, 'loginList': strategyList });
		} else {
			let now = Date.now();
			let id = req.query.id || "ADMIN";
			let lp = {
				id: id,
				sid: req.sessionID,
				token: "local-" + req.sessionID,
				guest: false,
				name: "LOCAL #" + id,
				nickname: "LOCAL #" + id,
				title: "LOCAL #" + id,
				birth: [4, 16, 0],
				_age: { min: 20, max: undefined }
			};
			MainDB.session.upsert(['_id', req.sessionID]).set({
				'profile': lp,
				'createdAt': now
			}).on(function ($res) {
				MainDB.users.update(['_id', id]).set(['lastLogin', now]).on();
				req.session.admin = true;
				req.session.profile = lp;
				req.session.save(() => {
					res.redirect("/");
				});
			});
		}
	});

	Server.get("/logout", (req, res) => {
		if (!req.session.profile || req.session.profile.guest) {
			return res.redirect("/");
		} else {
			req.session.destroy(() => {
				res.clearCookie('connect.sid');
				res.redirect('/');
			});
		}
	});

	Server.get("/loginfail", (req, res) => {
		page(req, res, "loginfail");
	});
}