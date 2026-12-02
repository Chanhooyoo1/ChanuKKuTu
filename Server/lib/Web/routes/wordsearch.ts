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
import Const = require('../../const');

var Language = {
    'ko_KR': require(require("../../sub/paths").libPath("Web/lang/ko_KR.json")),
};

export const run = function (Server, page) {
    Server.get("/wordsearch", function (req, res) {
        page(req, res, "wordsearch", {
            'KO_THEME': Const.KO_THEME,
            'KO_INJEONG': Const.KO_INJEONG
        });
    });

    function escapeRegExp(str: string) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    Server.get("/api/wordsearch/:theme", function (req, res) {
        var theme = String(req.params.theme || "").trim();
        var limit = Math.min(Math.max(1, Number(req.query.limit) || 100), 1000);
        var offset = Math.max(0, Number(req.query.offset) || 0);

        if (!theme || theme.length > 50) {
            return res.send({ error: 400, message: "주제를 찾을 수 없습니다." });
        }

        var themeRegex = new RegExp("(^|,)\\s*" + escapeRegExp(theme) + "\\s*(,|$)");
        var countSql = `SELECT COUNT(*)::int AS total FROM kkutu_ko WHERE theme ~ '${themeRegex.source.replace(/'/g, "''")}'`;
        MainDB.kkutu['ko'].direct(countSql, function (err, countRes) {
            var total = (!err && countRes && countRes.rows && countRes.rows[0]) ? Number(countRes.rows[0].total) : 0;
            if (!total) {
                return res.send({ error: 404, message: "해당 주제에 단어가 없습니다.", words: [] });
            }
            MainDB.kkutu['ko'].find(['theme', themeRegex]).skip(offset).limit(limit).on(function ($body) {
                if (!$body || $body.length === 0) {
                    return res.send({ error: 404, message: "해당 주제에 단어가 없습니다.", words: [] });
                }
                var words = $body.map(function (word) {
                    return {
                        word: word._id,
                        mean: word.mean || "",
                        type: word.type || "",
                        hit: word.hit || 0,
                        flag: word.flag || 0
                    };
                });
                res.send({ error: 0, words: words, total: total });
            });
        });
    });

    Server.get("/api/wordsearch/themes/list", function (req, res) {
        var langData = Language['ko_KR']['kkutu'];
        function buildThemeList(codes: string[]) {
            return codes.map(function (themeCode) {
                return {
                    code: themeCode,
                    name: langData['theme_' + themeCode] || themeCode
                };
            }).sort(function (a, b) {
                return a.name.localeCompare(b.name, 'ko');
            });
        }

        var themeList = buildThemeList(Const.KO_THEME).concat(buildThemeList(Const.KO_INJEONG));
        res.send({
            error: 0,
            themes: themeList,
            total: themeList.length
        });
    });

    Server.get("/api/wordsearch/:theme/download", function (req, res) {
        var theme = String(req.params.theme || "").trim();

        if (!theme || theme.length > 50) {
            return res.send({ error: 400, message: "주제를 찾을 수 없습니다." });
        }

        var themeRegex = new RegExp("(^|,)\\s*" + escapeRegExp(theme) + "\\s*(,|$)");
        MainDB.kkutu['ko'].find(['theme', themeRegex]).limit(['_id', true], ['theme', true])
            .on(function ($body) {
                if (!$body || $body.length === 0) {
                    return res.send({ error: 404, message: "해당 주제에 단어가 없습니다." });
                }

                var filteredWords = $body.filter(function (word) {
                    if (!word.theme) return false;

                    var themes = word.theme.toString().split(',').map(function (t) {
                        return t.trim();
                    });
                    return themes.indexOf(theme) !== -1;
                });

                if (filteredWords.length === 0) {
                    return res.send({ error: 404, message: "해당 주제에 단어가 없습니다." });
                }

                var sortedWords = filteredWords.sort(function (a, b) {
                    return a._id.localeCompare(b._id, 'ko');
                });

                var content = sortedWords.map(function (word) {
                    return word._id;
                }).join('\n');

                var langData = Language['ko_KR']['kkutu'];
                var themeName = langData['theme_' + theme] || theme;
                var filename = encodeURIComponent(themeName + '.txt');

                res.setHeader('Content-Type', 'text/plain; charset=utf-8');
                res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${filename}`);
                res.send(content);
            });
    });
};
