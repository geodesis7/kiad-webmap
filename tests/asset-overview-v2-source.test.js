"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const root = path.join(__dirname, "..", "webmap");
const source = fs.readFileSync(path.join(root, "js", "asset-overview.js"), "utf8");
const auth = fs.readFileSync(path.join(root, "js", "auth.js"), "utf8");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const map = fs.readFileSync(path.join(root, "js", "map.js"), "utf8");
const tileRouting = map.slice(0, map.indexOf("const PROJECT_BOUNDS"));
const sourceSelection = source.slice(0, source.indexOf("const ASSET_OVERVIEW_LAYER_ID"));

function overviewTileUrl(hostname, origin) {
    return vm.runInNewContext(
        `${tileRouting}\n${sourceSelection}\ngetVectorTileUrl(ASSET_OVERVIEW_SOURCE_LAYER)`,
        { window: { location: { hostname, origin } } }
    );
}

test("local development and production use V2 on their respective tile services", () => {
    const layer = "public.web_asset_overview_points_v2/{z}/{x}/{y}.pbf";
    assert.equal(overviewTileUrl("kiad.tr", "https://kiad.tr"), `https://kiad.tr/tiles/${layer}`);
    assert.equal(overviewTileUrl("127.0.0.1", "http://127.0.0.1:5500"), `http://127.0.0.1:57801/tiles/${layer}`);
    assert.equal(overviewTileUrl("localhost", "http://localhost:5500"), `http://127.0.0.1:57801/tiles/${layer}`);
});

test("tile URL and MapLibre source-layer use the same selected source", () => {
    assert.match(source, /getVectorTileUrl\(ASSET_OVERVIEW_SOURCE_LAYER\)/);
    assert.match(source, /"source-layer": ASSET_OVERVIEW_SOURCE_LAYER/);
});

test("cache versions load the source switch", () => {
    assert.match(auth, /asset-overview\.js\?v=4/);
    assert.match(html, /auth\.js\?v=51/);
});
