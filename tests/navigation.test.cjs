const assert = require("node:assert/strict");
const { test } = require("node:test");
const vm = require("node:vm");
const { buildSync } = require("esbuild");

const [{ text: bundle }] = buildSync({
  entryPoints: ["src/main.ts"],
  bundle: true,
  external: ["obsidian"],
  format: "cjs",
  write: false,
}).outputFiles;

function setup(initialPath, ready = true) {
  const root = {};
  const tabs = [];
  let active;
  let onReady;

  class Plugin {
    callbacks = [];
    register(callback) { this.callbacks.push(callback); }
    unload() { this.callbacks.reverse().forEach((callback) => callback()); }
  }

  class WorkspaceLeaf {
    constructor(path) { this.path = path; }
    getRoot() { return root; }
    getViewState() {
      return this.path ? { type: "markdown", state: { file: this.path } } : { type: "empty" };
    }
    setEphemeralState(state) { this.ephemeralState = state; }
    detach() { tabs.splice(tabs.indexOf(this), 1); }
    async openFile(file, options) {
      await file.beforeOpen;
      this.path = file.path;
      if (options?.active) active = this;
    }
  }

  const source = new WorkspaceLeaf(initialPath);
  tabs.push(source);
  active = source;

  const workspace = Object.assign(Object.create({
    getLeaf(kind) {
      if ((!kind && !active.pinned) || (!active.path && kind === "tab")) return active;
      const leaf = new WorkspaceLeaf();
      tabs.push(leaf);
      if (!kind) active = leaf;
      return leaf;
    },
  }), {
    rootSplit: root,
    iterateRootLeaves: (callback) => tabs.forEach(callback),
    setActiveLeaf: (leaf) => { active = leaf; },
    revealLeaf: async () => {},
    onLayoutReady: (callback) => { onReady = callback; },
  });

  const module = { exports: {} };
  vm.runInNewContext(bundle, { module, require: () => ({ Plugin, WorkspaceLeaf }) });
  const plugin = new module.exports.default();
  plugin.app = { workspace };
  const original = WorkspaceLeaf.prototype.openFile;
  plugin.onload();
  if (ready) onReady();

  return { workspace, source, tabs, active: () => active, plugin, onReady, original };
}

test("ordinary navigation preserves the source and uses the full vault path", async () => {
  const { workspace, source, tabs, active } = setup("one/note.md");
  await workspace.getLeaf(false).openFile({ path: "two/note.md" });
  assert.equal(source.path, "one/note.md");
  assert.equal(active().path, "two/note.md");
  await workspace.getLeaf(false).openFile({ path: "one/note.md" }, { eState: { subpath: "#Heading" } });
  assert.equal(active(), source);
  assert.deepEqual(source.ephemeralState, { subpath: "#Heading" });
  assert.equal(tabs.length, 2);
});

test("the first file fills an empty tab; explicit opens can duplicate it", async () => {
  const { workspace, source, tabs } = setup();
  const file = { path: "note.md" };
  await workspace.getLeaf().openFile(file);
  assert.equal(source.path, file.path);
  await workspace.getLeaf("tab").openFile(file);
  await workspace.getLeaf("split", "vertical").openFile(file);
  assert.equal(tabs.length, 3);
});

test("reusing a pinned file removes the empty destination created by Obsidian", async () => {
  const { workspace, source, tabs, active } = setup("pinned.md");
  source.pinned = true;
  const placeholder = workspace.getLeaf(false);
  assert.equal(tabs.length, 2);
  await placeholder.openFile({ path: "pinned.md" });
  assert.deepEqual(tabs, [source]);
  assert.equal(active(), source);
});

test("concurrent requests open a file only once", async () => {
  const { workspace, tabs } = setup("source.md");
  const file = { path: "note.md", beforeOpen: Promise.resolve() };
  await Promise.all([
    workspace.getLeaf().openFile(file),
    workspace.getLeaf().openFile({ ...file }),
  ]);
  assert.deepEqual(tabs.map((leaf) => leaf.path), ["source.md", "note.md"]);
});

test("failed opens remove only the empty tab created by the plugin", async () => {
  const { workspace, tabs, source } = setup("source.md");
  await assert.rejects(
    workspace.getLeaf().openFile({ path: "bad.md", beforeOpen: Promise.reject(new Error("failed")) }),
    /failed/,
  );
  assert.deepEqual(tabs, [source]);
  await workspace.getLeaf().openFile({ path: "next.md" });
  assert.equal(tabs.length, 2);
});

test("unloading restores inherited methods and cancels pending layout setup", async () => {
  for (const ready of [true, false]) {
    const { workspace, plugin, onReady, original, source, tabs } = setup("source.md", ready);
    plugin.unload();
    if (!ready) onReady();
    assert.equal(Object.hasOwn(workspace, "getLeaf"), false);
    assert.equal(source.openFile, original);
    await workspace.getLeaf().openFile({ path: "native.md" });
    assert.equal(source.path, "native.md");
    assert.equal(tabs.length, 1);
  }
});
