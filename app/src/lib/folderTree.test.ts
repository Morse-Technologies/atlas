import { describe, expect, it } from "vitest";
import { filesWithin, folderTree } from "./folderTree";

const paths = (...list: string[]) => list.map((path) => ({ path }));

describe("folderTree", () => {
  it("nests files under the folders of their path, with either slash", () => {
    const root = folderTree(paths("Quality/PNT/a.pdf", "\\\\srv\\share\\b.pdf", "Quality/c.pdf"));
    expect(root.folders.map((f) => f.name)).toEqual(["Quality", "srv"]);
    expect(root.folders[0].files).toHaveLength(1);
    expect(root.folders[0].folders[0].files[0].path).toBe("Quality/PNT/a.pdf");
  });

  it("keeps a file without folders at the root", () => {
    expect(folderTree(paths("loose.pdf")).files).toHaveLength(1);
  });

  it("counts the files below a folder", () => {
    expect(filesWithin(folderTree(paths("a/b/1", "a/2", "3")))).toBe(3);
  });

  it("is an empty root for no files", () => {
    expect(folderTree([])).toEqual({ name: "", path: "", folders: [], files: [] });
  });
});
