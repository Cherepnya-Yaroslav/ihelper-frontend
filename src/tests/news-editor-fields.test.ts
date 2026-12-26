import { readFileSync } from "fs";
import { join } from "path";
const editorScript = readFileSync(
  join(
    process.cwd(),
    "wordpress/content/plugins/external-news-manager/assets/classification.js"
  ),
  "utf8"
);

test("editor selects platforms or general material and keeps Gutenberg category edits in sync", () => {
  document.body.innerHTML = `<div id="enm-classification-fields">
    <input type="checkbox" name="enm_classification[directions][]" value="marketplaces" checked>
    <input type="checkbox" name="enm_classification[platforms][]" value="ozon">
    <input type="checkbox" name="enm_classification[general]" value="1" checked>
    <input type="checkbox" name="enm_classification[types][]" value="news" checked>
    <p data-enm-status></p></div>`;
  let categories = [4, 2, 999];
  let subscription = () => {};
  const editPost = jest.fn(
    (value: {
      categories: number[];
    }) => {
      categories = value.categories;
      subscription();
    }
  );
  Object.assign(window, {
    enmClassification: {
      map: {
        directions: { marketplaces: 4 },
        platforms: { ozon: 22 },
        types: { news: 2 }
      },
      defaultCategory: 1
    },
    wp: {
      data: {
        select: () => ({
          getEditedPostAttribute: () =>
            categories
        }),
        dispatch: () => ({ editPost }),
        subscribe: (
          callback: () => void
        ) => {
          subscription = callback;
          return jest.fn();
        }
      }
    }
  });
  new Function(editorScript)();
  document.dispatchEvent(
    new Event("DOMContentLoaded")
  );
  const platform =
    document.querySelector<HTMLInputElement>(
      '[value="ozon"]'
    )!;
  const general =
    document.querySelector<HTMLInputElement>(
      '[value="1"]'
    )!;
  platform.click();
  expect(general.checked).toBe(false);
  expect(categories).toEqual(
    expect.arrayContaining([
      4, 2, 22, 999
    ])
  );
  general.click();
  expect(platform.checked).toBe(false);
  expect(categories).toEqual(
    expect.arrayContaining([4, 2, 999])
  );
  expect(categories).not.toContain(22);
  categories = [4, 22];
  subscription();
  expect(platform.checked).toBe(true);
  expect(general.checked).toBe(false);
  expect(
    document.querySelector(
      "[data-enm-status]"
    )
  ).toHaveTextContent("тип публикации");
  document.body.innerHTML = "";
});
