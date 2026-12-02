const File = require("fs");
const { resolve } = require("path");
const { BannerPlugin, DefinePlugin } = require("webpack");
const TerserPlugin = require('terser-webpack-plugin');
const { VueLoaderPlugin } = require('vue-loader');
const { getSystemErrorName } = require("util");

const LICENSE = [
	"Rule the words! KKuTu Online",
	"Copyright (C) 2017 JJoriping(op@jjo.kr)",
	"",
	"This program is free software: you can redistribute it and/or modify",
	"it under the terms of the GNU General Public License as published by",
	"the Free Software Foundation, either version 3 of the License, or",
	"(at your option) any later version.",
	"",
	"This program is distributed in the hope that it will be useful,",
	"but WITHOUT ANY WARRANTY; without even the implied warranty of",
	"MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the",
	"GNU General Public License for more details.",
	"",
	"You should have received a copy of the GNU General Public License",
	"along with this program. If not, see <http://www.gnu.org/licenses/>."
].join('\n');

class ConcatPlugin {
	constructor({ files, destination }) {
		this.files = files;
		this.destination = destination;
	}
	apply(compiler) {
		const result = ["/**", LICENSE, "*/", "(function(){"];

		compiler.hooks.beforeCompile.tap("ConcatPlugin", () => {
			this.files
				.filter(file => File.existsSync(file))
				.forEach(file => result.push(File.readFileSync(file, "utf8")));
			result.push("})();");
			File.writeFileSync(this.destination, result.join("\n"), { encoding: "UTF-8" });
		});
	}
}

const sourcePath = resolve(__dirname, "dist/client");
const gameSourcePath = resolve(sourcePath, "kkutu");
const vueEntryPath = resolve(__dirname, "Web/client/entries");
const distributionPath = resolve(__dirname, "Web/public/js");
const files = File.existsSync(sourcePath)
	? File.readdirSync(sourcePath, { withFileTypes: true })
		.filter(u => u.isFile() && /\.js$/.test(u.name)) // TS 컴파일 결과(.js)만 번들한다
		.map(u => u.name)
	: [];

const vueEntries = File.existsSync(vueEntryPath)
	? File.readdirSync(vueEntryPath, { withFileTypes: true })
		.filter(u => u.isFile() && /\.ts$/.test(u.name))
		.reduce((acc, file) => {
			acc[file.name.substring(0, file.name.length - 3)] = resolve(vueEntryPath, file.name);
			return acc;
		}, {})
	: {};

const legacyEntries = files.reduce((etr, file) => {
	const name = file.substring(0, file.length - 3);
	if (!vueEntries[name]) {
		etr[name] = resolve(sourcePath, file);
	}
	return etr;
}, {
	in_game_kkutu: resolve(sourcePath, "in_game_kkutu.js"),
});

module.exports = {
	mode: "production",
	target: "web",
	/*
		inline-source-map은 개발 시 개발자 도구 이용을 쉽게 해 줍니다.
		production mode에서는 주석 처리하는 것을 권장합니다. (파일 용량이 커짐)
	*/
	// devtool: "inline-source-map",
	entry: {
		...legacyEntries,
		...vueEntries,
	},
	resolve: {
		extensions: [".ts", ".js", ".vue", ".json"],
	},
	module: {
		rules: [
			{
				test: /\.vue$/,
				loader: "vue-loader",
			},
			{
				test: /\.ts$/,
				include: [resolve(__dirname, "Web/client")],
				loader: "ts-loader",
				options: {
					configFile: resolve(__dirname, "tsconfig.vue.json"),
					appendTsSuffixTo: [/\.vue$/],
					transpileOnly: false,
				},
			},
		],
	},
	output: {
		path: distributionPath,
		filename: "[name].min.js"
	},
	plugins: [
		new VueLoaderPlugin(),
		new DefinePlugin({
			__VUE_OPTIONS_API__: JSON.stringify(true),
			__VUE_PROD_DEVTOOLS__: JSON.stringify(false),
			__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: JSON.stringify(false),
		}),
		new ConcatPlugin({
			files: [
				resolve(gameSourcePath, "head.js"),
				resolve(gameSourcePath, "ready.js"),
				resolve(gameSourcePath, "rule_classic.js"),
				resolve(gameSourcePath, "rule_jaqwi.js"),
				resolve(gameSourcePath, "rule_crossword.js"),
				resolve(gameSourcePath, "rule_typing.js"),
				resolve(gameSourcePath, "rule_daneo.js"),
				resolve(gameSourcePath, "rule_hunmin.js"),
				resolve(gameSourcePath, "rule_sock.js"),
				resolve(gameSourcePath, "rule_moqwi.js"),
				resolve(gameSourcePath, "rule_all.js"),
				resolve(gameSourcePath, "rule_speedquiz.js"),
				resolve(gameSourcePath, "rule_picturequiz.js"),
				resolve(gameSourcePath, "rule_scramble.js"),
				resolve(gameSourcePath, "rule_wordstack.js"),
				resolve(gameSourcePath, "body.js"),
				resolve(gameSourcePath, "tail.js"),
			],
			destination: resolve(sourcePath, "in_game_kkutu.js")
		}),
		new BannerPlugin(LICENSE),
	],
	optimization: {
		minimizer: [new TerserPlugin({
			extractComments: false,
		})],
	},
};