/** A folder of the tree: its own files and the folders inside it. */
export type Folder<T> = { name: string; path: string; folders: Folder<T>[]; files: T[] };

const emptyFolder = <T>(name: string, path: string): Folder<T> => ({ name, path, folders: [], files: [] });

function childOf<T>(parent: Folder<T>, name: string): Folder<T> {
  const found = parent.folders.find((f) => f.name === name);
  if (found) return found;
  const created = emptyFolder<T>(name, `${parent.path}/${name}`);
  parent.folders.push(created);
  return created;
}

function sortByName<T>(folder: Folder<T>): Folder<T> {
  folder.folders.sort((a, b) => a.name.localeCompare(b.name)).forEach(sortByName);
  return folder;
}

/** Groups items by the folders of their path; paths may use either slash (network shares use backslashes). */
export function folderTree<T extends { path: string }>(items: readonly T[]): Folder<T> {
  const root = emptyFolder<T>("", "");
  for (const item of items) {
    const folders = item.path.split(/[\\/]+/).filter(Boolean).slice(0, -1);
    folders.reduce(childOf<T>, root).files.push(item);
  }
  return sortByName(root);
}

/** Every file in a folder and below it. */
export const filesWithin = <T>(folder: Folder<T>): number => folder.folders.reduce((n, f) => n + filesWithin(f), folder.files.length);
