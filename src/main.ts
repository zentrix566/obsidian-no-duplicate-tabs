import {
  Plugin,
  WorkspaceLeaf,
  type OpenViewState,
  type PaneType,
  type SplitDirection,
  type TFile,
} from "obsidian";

export default class NoDuplicateTabsPlugin extends Plugin {
  onload(): void {
    let unloaded = false;
    this.register(() => {
      unloaded = true;
    });

    this.app.workspace.onLayoutReady(() => {
      if (!unloaded) this.installNavigation();
    });
  }

  private installNavigation(): void {
    const workspace = this.app.workspace;
    // eslint-disable-next-line @typescript-eslint/unbound-method -- Invoke with the original receiver and restore by identity.
    const originalGetLeaf = workspace.getLeaf;
    const originalSplitLeaf: (
      this: typeof workspace,
      kind: "split",
      direction?: SplitDirection,
    ) => WorkspaceLeaf = originalGetLeaf;
    // eslint-disable-next-line @typescript-eslint/unbound-method -- Invoke with the destination leaf and restore by identity.
    const originalOpenFile = WorkspaceLeaf.prototype.openFile;
    const ownGetLeaf = Object.getOwnPropertyDescriptor(workspace, "getLeaf");
    const explicitLeaves = new WeakSet<WorkspaceLeaf>();
    const defaultPlaceholders = new WeakSet<WorkspaceLeaf>();
    const openingLeaves = new Map<WorkspaceLeaf, Promise<void>>();
    const openingFiles = new Map<string, Promise<void>>();
    let enabled = true;

    // Remember explicit destinations without changing how Obsidian creates them.
    function getLeaf(this: typeof workspace, kind?: PaneType | boolean, direction?: SplitDirection) {
      const previousLeaves = new Set<WorkspaceLeaf>();
      if (enabled && !kind) {
        this.iterateRootLeaves((leaf) => {
          previousLeaves.add(leaf);
        });
      }

      const leaf = kind === "split"
        ? originalSplitLeaf.call(this, kind, direction)
        : originalGetLeaf.call(this, kind);
      if (enabled) {
        if (kind) {
          explicitLeaves.add(leaf);
          defaultPlaceholders.delete(leaf);
        } else {
          explicitLeaves.delete(leaf);
          if (!previousLeaves.has(leaf) && leaf.getViewState().type === "empty") {
            defaultPlaceholders.add(leaf);
          }
        }
      }
      return leaf;
    };

    async function openFile(this: WorkspaceLeaf, file: TFile, options?: OpenViewState): Promise<void> {
      if (
        !enabled || !file || this.getRoot() !== workspace.rootSplit ||
        explicitLeaves.delete(this) || options?.active === false || options?.group
      ) {
        return originalOpenFile.call(this, file, options);
      }

      const path = file.path;
      const pending = openingFiles.get(path) ?? openingLeaves.get(this);
      if (pending) {
        await pending.catch(() => undefined);
        return openFile.call(this, file, options);
      }

      const sourceState = this.getViewState();
      let existing = sourceState.state?.file === path ? this : undefined;
      const leaves = new Set<WorkspaceLeaf>();
      workspace.iterateRootLeaves((leaf) => {
        leaves.add(leaf);
        if (!existing && leaf.getViewState().state?.file === path) existing = leaf;
      });

      const target = existing ?? (
        sourceState.type === "empty" && !sourceState.pinned
          ? this
          : originalGetLeaf.call(workspace, "tab")
      );
      const pendingTarget = openingLeaves.get(target);
      if (pendingTarget) {
        await pendingTarget.catch(() => undefined);
        return openFile.call(this, file, options);
      }

      const created = target !== this && !leaves.has(target);
      const placeholder = defaultPlaceholders.delete(this) && sourceState.type === "empty";
      const operation = (async () => {
        if (existing && !options?.state) {
          workspace.setActiveLeaf(existing, { focus: true });
          if (options?.eState) {
            await workspace.revealLeaf(existing);
            existing.setEphemeralState(options.eState);
          }
          return;
        }

        await originalOpenFile.call(target, file, {
          ...options,
          active: true,
          state: { ...options?.state },
        });
      })();

      openingFiles.set(path, operation);
      openingLeaves.set(target, operation);
      try {
        await operation;
      } finally {
        openingFiles.delete(path);
        openingLeaves.delete(target);
        if (placeholder && this.getViewState().type === "empty") this.detach();
        if (created && target.getViewState().type === "empty") target.detach();
      }
    }

    workspace.getLeaf = getLeaf;
    WorkspaceLeaf.prototype.openFile = openFile;
    this.register(() => {
      enabled = false;
      // Leave later wrappers in place. Our wrappers become pass-throughs if retained.
      if (workspace.getLeaf === getLeaf) {
        if (ownGetLeaf) Object.defineProperty(workspace, "getLeaf", ownGetLeaf);
        else Reflect.deleteProperty(workspace, "getLeaf");
      }
      if (WorkspaceLeaf.prototype.openFile === openFile) {
        WorkspaceLeaf.prototype.openFile = originalOpenFile;
      }
    });
  }
}
