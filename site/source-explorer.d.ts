export declare const SOURCE_FOLDER_ROOT_PATH = "";
export type SourceFileListItemLike = {
    id: string;
    name: string;
    active?: boolean;
    versionCount?: number;
};
export type SourceFileTreeNode = {
    kind: 'folder' | 'file';
    key: string;
    label: string;
    path: string;
    depth: number;
    fileId?: string;
    active?: boolean;
    versionCount?: number;
    children?: SourceFileTreeNode[];
};
export type VisibleSourceFileTreeNode = {
    kind: 'folder' | 'file';
    key: string;
    label: string;
    path: string;
    depth: number;
    fileId?: string;
    active?: boolean;
    versionCount?: number;
    hasChildren?: boolean;
};
export declare function normalizeSourceFolderPath(v: unknown): string;
export declare function buildSourceFileTree(sourceFiles: ReadonlyArray<SourceFileListItemLike> | undefined): {
    root: SourceFileTreeNode;
};
export declare function flattenVisibleSourceFileTree(args: {
    root: SourceFileTreeNode;
    expandedPaths: ReadonlySet<string>;
}): VisibleSourceFileTreeNode[];
export declare function expandSourceFolderAncestors(args: {
    expandedPaths: ReadonlySet<string>;
    selectedFolderPath: string;
}): Set<string>;
export declare function toggleSourceFolderPath(expandedPaths: ReadonlySet<string>, path: string): Set<string>;
export declare function listPersistedSourceFolderPaths(expandedPaths: Iterable<string>): string[];
export declare function resolveSourceParentFolderPath(path: string): string;
export declare function mountSourceExplorer(host: HTMLElement, options: {
    items: ReadonlyArray<SourceFileListItemLike>;
    selectedId?: string;
    label?: string;
    onOpen: (id: string) => void;
}): void;
export declare function createVarianceBar(document: Document, low: number, high: number, scale: number, label: string): HTMLElement;

export type TreeRowIdentity = { key: string; depth: number };
export type TreeRowIndexEntry = TreeRowIdentity & { start: number; end: number; ancestors: TreeRowIndexEntry[]; last: boolean };
export type TreeGuideSegment = { key: string; depth: number; shape: 'i' | 'l'; first: boolean; selectedShape?: 'i' | 'l'; hoverShape?: 'i' | 'l' };
export declare function indexTreeRows(rows: readonly TreeRowIdentity[]): Map<string, TreeRowIndexEntry>;
export declare function treeGuideSegments(index: ReadonlyMap<string, TreeRowIndexEntry>, key: string, activeKey: string | null, selectedKey?: string | null): TreeGuideSegment[];
export declare function sourceTreeFileIcon(name: string): 'FileJson2' | 'FileCode2' | 'FileImage' | 'FileText';
