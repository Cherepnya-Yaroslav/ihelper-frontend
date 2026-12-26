import { fireEvent, render } from "@testing-library/react";
import { sendLead } from "@/shared/lib/submit-lead";
import { ArticleContent } from "@/widgets/infohub/ui/article-content";
import { InfohubPostCard } from "@/widgets/infohub/ui/infohub-post-card";
import type { Post } from "@/shared/types/utils";

it("reveals a loaded cover without discarding the title and ends the placeholder on a broken inline image", () => {
  const post = {
    title: "Продажи", slug: "sales", date: "2026-01-01", id: "1",
    featuredImage: { node: { sourceUrl: "/img/news-demo/1619.jpg" } }
  } as Post;
  const view = render(<InfohubPostCard post={post} />);
  const cover = view.container.querySelector("article img")!;
  expect(view.getByRole("link", { name: "Продажи" })).toBeVisible();
  expect(view.container.querySelector("[data-skeleton=cover]")).toBeInTheDocument();
  fireEvent.load(cover);
  expect(view.container.querySelector("[data-skeleton=cover]")).toBeNull();

  view.rerender(<ArticleContent html={'<p>Текст</p><img src="/photo.jpg" alt="Фото" />'} />);
  const inline = view.getByRole("img", { name: "Фото" });
  expect(inline).toHaveAttribute("data-loading-image", "pending");
  fireEvent.error(inline);
  expect(inline).toHaveAttribute("data-loading-image", "failed");
  expect(view.getByText("Текст")).toBeVisible();
});

it("bounds the wait for lead confirmation and never silently resubmits", async () => {
  const originalFetch = global.fetch;
  jest.useFakeTimers();
  try {
    global.fetch = jest.fn((_url, options) => new Promise<Response>((_, reject) => {
      options?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
    }));
    const submission = sendLead({ phone: "", message: "Тест" });
    jest.advanceTimersByTime(30000);
    await expect(submission).rejects.toThrow("Не получили подтверждение отправки");
    expect(global.fetch).toHaveBeenCalledTimes(1);
  } finally {
    global.fetch = originalFetch;
    jest.useRealTimers();
  }
});
