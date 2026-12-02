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

const DEBUG = true;

import _Escape = require('pg-escape');
var Escape = function (str: string, ..._rest: any[]) {
	var i = 1;
	var args = arguments;

	return str.replace(/%([%sILQkKV])/g, function (_, type) {
		if ('%' == type) return '%';

		var arg = args[i++];
		switch (type) {
			case 's': return _Escape.string(arg);
			case 'I': return _Escape.ident(arg);
			case 'L': return _Escape.literal(arg);
			case 'Q': return _Escape.dollarQuotedString(arg);
			case 'k': return _Escape.asSKey(arg);
			case 'K': return _Escape.asKey(arg);
			case 'V': return _Escape.asValue(arg);
		}
	});
};
import Lizard = require('./lizard');
import * as JLog from './jjlog';

// (JSON ENDPOINT) KEY
_Escape.asSKey = function (val) {
	var c;

	if (val.indexOf(".") == -1) return _Escape.asKey(val);
	c = val.split('.').map(function (item, x) { return x ? _Escape.literal(item) : _Escape.ident(item); });

	return c.slice(0, c.length - 1).join('->') + '->>' + c[c.length - 1];
};
// KEY
_Escape.asKey = function (val) {
	if (val.indexOf(".") == -1) {
		var v = _Escape.ident(val);

		if (v.charAt(0) == "\"") return v;
		else return "\"" + v + "\"";
	}
	var ar = val.split('.'), aEnd = ar.pop();

	return ar.map(function (item, x) { return x ? `'${_Escape.literal(item)}'` : _Escape.ident(item); }).join('->') + `->>'${aEnd}'`;
};
// VALUE
_Escape.asValue = function (val) {
	var type = typeof val;

	if (val === null || val === undefined) return "NULL";
	if (val instanceof Array) return _Escape.literal("{" + val.join(',') + "}");
	if (type == 'number') return isFinite(val) ? val : 0;
	if (type == 'string') return _Escape.literal(val);
	return _Escape.literal(JSON.stringify(val));
};

global.getType = function (obj) {
	if (obj === undefined || obj === null) return "";
	if (Array.isArray(obj)) return "Array";
	if (obj instanceof RegExp) return "RegExp";
	if (obj instanceof Date) return "Date";
	const t = typeof obj;
	if (t === "number") return "Number";
	if (t === "string") return "String";
	if (t === "boolean") return "Boolean";
	if (t === "function") return "Function";
	return obj.constructor && obj.constructor.name ? obj.constructor.name : "Object";
};
function query(_q) {
	var i, res = [];

	for (i in _q) if (_q[i]) res.push(_q[i]);

	return res;
}
function oQuery(_q) {
	var i, res = [];

	for (i in _q) if (_q[i]) res.push([i, _q[i]]);

	return res;
}
function uQuery(q, id) {
	var i, res = [], noId = true;

	for (i in q) {
		var c = q[i][0];

		if (q[i][0] == "_id") {
			noId = false;
		} else if (c.split) if ((c = c.split('.')).length > 1) {
			var jo = {}, j = jo;

			q[i][0] = c.shift();
			while (c.length > 1) {
				j = j[c.shift()] = {};
			}
			j[c.shift()] = q[i][1];
			q[i][1] = JSON.stringify(jo);
		}
		res.push([q[i][0], q[i][1]]);
	}
	if (noId) res.push(['_id', id]);
	return res;
}
function sqlSelect(q) {
	if (!Object.keys(q).length) return "*";

	return q.map(function (item) {
		if (!item[1]) throw new Error(item[0]);
		return Escape("%K", item[0]);
	}).join(', ');
}
function sqlWhere(q) {
	if (!Object.keys(q).length) return "TRUE";

	function wSearch(item) {
		var c;
		var v = item[1];

		if (v === null || v === undefined) return Escape("%K IS NULL", item[0]);
		if (typeof v === 'object') {
			if ((c = v['$not']) !== undefined) return Escape("NOT (%s)", wSearch([item[0], c]));
			if ((c = v['$nand']) !== undefined) return Escape("%K & %V = 0", item[0], c);
			if ((c = v['$lte']) !== undefined) return Escape("%K<=%V", item[0], c);
			if ((c = v['$gte']) !== undefined) return Escape("%K>=%V", item[0], c);
			if ((c = v['$gt']) !== undefined) return Escape("%K>%V", item[0], c);
			if ((c = v['$lt']) !== undefined) return Escape("%K<%V", item[0], c);
			if ((c = v['$in']) !== undefined) {
				if (!c.length) return "FALSE";
				return Escape("%I IN (%s)", item[0], c.map(function (i) { return Escape("%V", i); }).join(','));
			}
			if ((c = v['$nin']) !== undefined) {
				if (!c.length) return "TRUE";
				return Escape("%I NOT IN (%s)", item[0], c.map(function (i) { return Escape("%V", i); }).join(','));
			}
			if (v instanceof RegExp) return Escape("%K ~ %L", item[0], v.source);
		}
		return Escape("%K=%V", item[0], v);
	}
	return q.map(wSearch).join(' AND ');
}
function sqlSet(q, inc?) {
	if (!q) {
		JLog.warn("[sqlSet] 쿼리가 잘못되었습니다.");
		return null;
	}
	var doN = inc ? function (k, v) {
		return Escape("%K=%K+%V", k, k, v);
	} : function (k, v) {
		return Escape("%K=%V", k, v);
	}, doJ = inc ? function (k, p, ok, v) {
		JLog.warn("[sqlSet] JSON 객체 내부의 값을 증가시킬 수 없습니다.");
		return null; //Escape("%K=jsonb_set(%K,%V,CAST(CAST(%k AS bigint)+%V AS text),true)", k, k, p, ok, Number(v));
	} : function (k, p, ok, v) {
		return Escape("%K=jsonb_set(%K,%V,%V,true)", k, k, p, v);
	}
	return q.map(function (item) {
		var c = item[0].split('.');

		if (c.length == 1) {
			return doN(item[0], item[1]);
		}
		/* JSON 값 내부를 수정하기
			1. UPSERT 할 수 없다.
			2. 한 쿼리에 여러 값을 수정할 수 없다.
		*/
		if (typeof item[1] == 'number') item[1] = item[1].toString();
		return doJ(c[0], c.slice(1), item[0], item[1]);
	}).join(', ');
}
function sqlIK(q) {
	return q.map(function (item) {
		return Escape("%K", item[0]);
	}).join(', ');
}
function sqlIV(q) {
	return q.map(function (item) {
		return Escape("%V", item[1]);
	}).join(', ');
}
function isDataAvailable(data, chk) {
	var i, j;
	var path;
	var cursor;

	if (data == null) return false;
	for (i in chk) {
		cursor = data;
		path = i.split(".");
		for (j in path) {
			if (!cursor || cursor[path[j]] === null) return false;
			if (cursor.hasOwnProperty(path[j]) == chk[i]) cursor = cursor[path[j]];
			else return false;
		}
	}

	return true;
}
export class RedisTable {
	origin: any;
	key: string;

	constructor(origin: any, key: string) {
		this.origin = origin;
		this.key = key;
	}

	putGlobal(id: any, score: any) {
		const R = new Lizard.Tail();
		this.origin.zadd([this.key, score, id], function (_err: any, _res: any) {
			R.go(id);
		});
		return R;
	}

	getGlobal(id: any) {
		const R = new Lizard.Tail();
		this.origin.zrevrank([this.key, id], function (_err: any, res: any) {
			R.go(res);
		});
		return R;
	}

	getPage(pg: number, lpp: number) {
		const R = new Lizard.Tail();
		this.origin.zrevrange([this.key, pg * lpp, (pg + 1) * lpp - 1, "WITHSCORES"], function (err: any, res: any) {
			if (err || !res) return R.go({ page: pg, data: [] });
			const A = [];
			let rank = pg * lpp;
			const len = res.length;

			for (let i = 0; i < len; i += 2) {
				A.push({ id: res[i], rank: rank++, score: res[i + 1] });
			}
			R.go({ page: pg, data: A });
		});
		return R;
	}

	getSurround(id: any, rv?: number) {
		const R = new Lizard.Tail();
		const origin = this.origin;
		const key = this.key;

		rv = rv || 8;
		origin.zrevrank([key, id], function (err: any, res: any) {
			if (err || res === null || res === undefined) return R.go({ target: id, data: [] });
			const range = [Math.max(0, res - Math.round(rv! / 2 + 1)), 0];

			range[1] = range[0] + rv! - 1;
			origin.zrevrange([key, range[0], range[1], "WITHSCORES"], function (err: any, res: any) {
				if (err || !res) return R.go({ target: id, data: [] });

				const A = [], len = res.length;

				for (let i = 0; i < len; i += 2) {
					A.push({ id: res[i], rank: range[0]++, score: res[i + 1] });
				}
				R.go({ target: id, data: A });
			});
		});
		return R;
	}
}

export class PostgresPointer {
	origin: any;
	col: string;
	mode: string;
	q: any;
	flag: any;
	second: Record<string, any> = {};
	sorts: any = null;
	findLimit?: number;
	findSkip?: number;

	constructor(origin: any, col: string, mode: string, q: any, flag?: any) {
		this.origin = origin;
		this.col = col;
		this.mode = mode;
		this.q = q;
		this.flag = flag;
	}

	on(f?: any, chk?: any, onFail?: any) {
		const _my = this;
		const mode = this.mode;
		const col = this.col;
		const q = this.q;
		const origin = this.origin;
		let sql: any;
		let sq = _my.second['$set'];
		let uq: any;

		function preCB(err: any, res: any) {
			if (err) {
				JLog.error("쿼리 중 오류: " + sql);
				JLog.error("상황: " + err.toString());
				if (onFail) {
					JLog.log("onFail 호출 중...");
					onFail(err);
				} else if (mode == "findOne" || mode == "find") {
					try {
						callback(err, mode == "findOne" ? null : []);
					} catch (e: any) {
						JLog.error("오류 폴백 콜백 처리 중 예외: " + (e && e.stack ? e.stack : e));
					}
				}
				return;
			}
			try {
				if (res) {
					if (mode == "findOne") {
						if (res.rows) res = res.rows[0];
					} else if (res.rows) res = res.rows;
				}
				callback(err, res);
			} catch (e: any) {
				JLog.error("쿼리 결과 처리 중 오류: " + sql);
				JLog.error("상황: " + (e && e.stack ? e.stack : e));
				if (onFail) onFail(e);
			}
		}
		function callback(_err: any, doc: any) {
			if (f) {
				if (chk) {
					if (isDataAvailable(doc, chk)) f(doc);
					else {
						if (onFail) onFail(doc);
						else if (DEBUG) throw new Error("The data from " + mode + "[" + JSON.stringify(q) + "] was not available.");
						else JLog.warn("[" + JSON.stringify(q) + "]의 데이터를 사용할 수 없었습니다. 콜백이 취소되었습니다.");
					}
				} else f(doc);
			}
		}
		switch (mode) {
			case "findOne":
				_my.findLimit = 1;
			// fallthrough
			case "find":
				sql = Escape("SELECT %s FROM %I", sqlSelect(_my.second), col);
				if (q) sql += Escape(" WHERE %s", sqlWhere(q));
				if (_my.sorts) sql += Escape(" ORDER BY %s", _my.sorts.map(function (item: any) {
					return Escape("%K", item[0]) + ((item[1] == 1) ? ' ASC' : ' DESC');
				}).join(','));
				if (_my.findLimit) sql += Escape(" LIMIT %V", _my.findLimit);
				if (_my.findSkip) sql += Escape(" OFFSET %V", _my.findSkip);
				break;
			case "insert":
				sql = Escape("INSERT INTO %I (%s) VALUES (%s)", col, sqlIK(q), sqlIV(q));
				break;
			case "update":
				if (_my.second['$inc']) {
					sq = sqlSet(_my.second['$inc'], true);
				} else {
					sq = sqlSet(sq);
				}
				sql = Escape("UPDATE %I SET %s", col, sq);
				if (q) sql += Escape(" WHERE %s", sqlWhere(q));
				break;
			case "upsert":
				uq = uQuery(sq, q[0][1]);
				sql = Escape("INSERT INTO %I (%s) VALUES (%s)", col, sqlIK(uq), sqlIV(uq));
				sql += Escape(" ON CONFLICT (_id) DO UPDATE SET %s", sqlSet(sq));
				break;
			case "remove":
				sql = Escape("DELETE FROM %I", col);
				if (q) sql += Escape(" WHERE %s", sqlWhere(q));
				break;
			case "createColumn":
				sql = Escape("ALTER TABLE %I ADD COLUMN %K %I", col, q[0], q[1]);
				break;
			default:
				JLog.warn("처리되지 않은 모드: " + mode);
		}
		if (!sql) return JLog.warn("SQL이 정의되지 않았습니다. 이 호출은 무시됩니다.");
		origin.query(sql, preCB);
		return sql;
	}

	promise(): Promise<any> {
		return new Promise((resolve, reject) => {
			this.on((doc: any) => resolve(doc), undefined, (err: any) => reject(err));
		});
	}

	limit(...args: any[]) {
		const _data = args[0];
		if (global.getType(_data) == "Number") {
			this.findLimit = _data;
		} else {
			this.second = query(args);
			this.second.push(['_id', true]);
		}
		return this;
	}

	skip(_num: any) {
		this.findSkip = Math.max(0, Math.floor(Number(_num) || 0));
		return this;
	}

	sort(...args: any[]) {
		const _data = args[0];
		this.sorts = (global.getType(_data) == "Array") ? query(args) : oQuery(_data);
		return this;
	}

	set(...args: any[]) {
		const _data = args[0];
		this.second['$set'] = (global.getType(_data) == "Array") ? query(args) : oQuery(_data);
		return this;
	}

	soi(...args: any[]) {
		const _data = args[0];
		this.second['$setOnInsert'] = (global.getType(_data) == "Array") ? query(args) : oQuery(_data);
		return this;
	}

	inc(...args: any[]) {
		const _data = args[0];
		this.second['$inc'] = (global.getType(_data) == "Array") ? query(args) : oQuery(_data);
		return this;
	}
}

export class PostgresTable {
	origin: any;
	source: string;
	[key: string]: any;

	constructor(origin: any, col: string) {
		this.origin = origin;
		this.source = col;
	}

	findOne(...args: any[]) {
		return new PostgresPointer(this.origin, this.source, "findOne", query(args));
	}

	find(...args: any[]) {
		return new PostgresPointer(this.origin, this.source, "find", query(args));
	}

	insert(...args: any[]) {
		return new PostgresPointer(this.origin, this.source, "insert", query(args));
	}

	update(...args: any[]) {
		return new PostgresPointer(this.origin, this.source, "update", query(args));
	}

	upsert(...args: any[]) {
		return new PostgresPointer(this.origin, this.source, "upsert", query(args));
	}

	remove(...args: any[]) {
		return new PostgresPointer(this.origin, this.source, "remove", query(args));
	}

	createColumn(name: string, type: string) {
		return new PostgresPointer(this.origin, this.source, "createColumn", [name, type]);
	}

	direct(q: string, f: any) {
		JLog.warn("직접 쿼리: " + q);
		this.origin.query(q, f);
	}
}

export const Agent = function (this: any, type: string, origin: any) {
	this.RedisTable = function (key: string) {
		return new RedisTable(origin, key);
	};
	this.PostgresTable = function (col: string) {
		return new PostgresTable(origin, col);
	};
	this.Table = this[`${type}Table`];
};
/*exports.Mongo = function(col){
	var my = this;
	var pointer = function(mode, q, flag){
		var _my = this;
		_my.second = {};
		_my.sorts = null;
		
		this.on = function(f, chk, onFail){
			var c;
			
			function preCB(err, doc){
				if(mode == "find"){
					if(_my.sorts){
						doc = doc.sort(_my.sorts);
					}
					doc.toArray(callback);
				}else callback(err, doc);
			}
			function callback(err, doc){
				if(err){
					JLog.error("Error when querying: "+JSON.stringify(q));
					JLog.error("Context: "+err.toString());
					return;
				}
				
				if(f){
					if(chk){
						if(isDataAvailable(doc, chk)) f(doc);
						else{
							if(onFail) onFail(doc);
							else if(DEBUG) throw new Error("The data from "+mode+"["+JSON.stringify(q)+"] was not available.");
							else JLog.warn("The data from ["+JSON.stringify(q)+"] was not available. Callback has been canceled.");
						}
					}else f(doc);
				}
			}
			
			if(_my.findLimit){
				c = my.source[mode](q, flag, { limit: _my.findLimit }, preCB);
			}else{
				c = my.source[mode](q, _my.second, flag, preCB);
			}
		};
		// limit: find 쿼리에 걸린 문서를 필터링하는 지침을 정의한다.
		this.limit = function(_data){
			if(global.getType(_data) == "Number"){
				_my.findLimit = _data;
			}else{
				_my.second = query(arguments);
			}
			return this;
		};
		this.sort = function(_data){
			_my.sorts = query(arguments);
			return this;
		};
		// set: update 쿼리에 걸린 문서를 수정하는 지침을 정의한다.
		this.set = function(_data){
			_my.second['$set'] = (global.getType(_data) == "Array") ? query(arguments) : _data;
			return this;
		};
		// soi: upsert 쿼리에 걸린 문서에서, insert될 경우의 값을 정한다. (setOnInsert)
		this.soi = function(_data){
			_my.second['$setOnInsert'] = (global.getType(_data) == "Array") ? query(arguments) : _data;
			return this;
		};
		// inc: update 쿼리에 걸린 문서의 특정 값을 늘인다.
		this.inc = function(_data){
			_my.second = { $inc: (global.getType(_data) == "Array") ? query(arguments) : _data };
			return this;
		};
	};

	my.source = col;
	my.findOne = function(){
		return new pointer("findOne", query(arguments));
	};
	my.find = function(){
		return new pointer("find", query(arguments));
	};
	my.update = function(){
		return new pointer("update", query(arguments));
	};
	my.upsert = function(){
		return new pointer("update", query(arguments), { upsert: true });
	};
	my.remove = function(){
		return new pointer("remove", query(arguments));
	};
};*/