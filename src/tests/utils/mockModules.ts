import fs from "fs";
import path from "path";

type MockResult = {
  mocked: string[];
};

export function mockAllSvgsFrom(aliasPrefix: string, absoluteDir: string): MockResult {
  const mocked: string[] = [];

  function walk(dir: string, base: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(base, full);
      if (entry.isDirectory()) {
        walk(full, base);
      } else if (entry.isFile() && entry.name.endsWith(".svg")) {
        const moduleId = `${aliasPrefix}/${rel.replace(/\\\\/g, "/")}`;
        // Mock each SVG to a noop React component compatible with both default and named import
        jest.mock(moduleId, () => ({
          __esModule: true,
          default: () => null,
          ReactComponent: () => null,
        }));
        mocked.push(moduleId);
      }
    }
  }

  walk(absoluteDir, absoluteDir);
  return { mocked };
}


export function mockAllFromDirs(options: {
  aliasToAbsDir: Array<{ aliasPrefix: string; absoluteDir: string }>;
  exts?: string[];
}): MockResult {
  const exts = options.exts ?? [".svg"];
  const mocked: string[] = [];

  for (const { aliasPrefix, absoluteDir } of options.aliasToAbsDir) {
    function walk(dir: string, base: string) {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const full = path.join(dir, entry.name);
        const rel = path.relative(base, full);
        if (entry.isDirectory()) {
          walk(full, base);
        } else if (entry.isFile() && exts.some((e) => entry.name.endsWith(e))) {
          const moduleId = `${aliasPrefix}/${rel.replace(/\\/g, "/")}`;
          jest.mock(moduleId, () => ({
            __esModule: true,
            default: () => null,
            ReactComponent: () => null,
          }));
          mocked.push(moduleId);
        }
      }
    }

    walk(absoluteDir, absoluteDir);
  }

  return { mocked };
}


