"use client";

import { withTypography } from "@/shared/lib/typography";
import { htmlTypography } from "@/shared/lib/html-typography";
import {
  SectionBlogBanner
} from "@/widgets/section";
import {
  LayoutContent,
  LayoutContext,
  LayoutFooter,
  LayoutHeader
} from "@/widgets/layout";
import TelegramIcon from "@/shared/icons/telegram-small.svg";
import Share2Icon from "@/shared/icons/share.svg";
import TelegramFillIcon from "@/shared/icons/telegram-fill.svg";
import VkFillIcon from "@/shared/icons/vk-fill.svg";
import { Badge } from "@/shared/ui/badge";
import ArticleLoading from "./loading";
import { ArticleContent } from "@/widgets/infohub/ui/article-content";
import { LoadingImage } from "@/shared/ui/loading-image";
import { ShimmerSkeleton } from "@/shared/ui/shimmer-skeleton";
import {
  Clock3Icon,
  EyeIcon,
  ShareIcon
} from "lucide-react";
import UiLink from "@/shared/ui/ui-link";
import {
  useParams,
  useSearchParams
} from "next/navigation";
import {
  useTrackViewMutation,
  useTrackShareMutation
} from "@/lib/api";
import ReadingTime from "@/shared/ui/reading-time";
import {
  useEffect,
  useMemo,
  useState
} from "react";
import logger from "@/lib/logger";
import { sectionHref } from "@/shared/lib/site-filters";
import { usePublicationDetail } from "@/widgets/infohub/ui/use-publication-detail";
import { infohubCategoryHref } from "@/widgets/infohub/config/filters";
import {
  buildSharePath,
  decodeBase64Url,
  decodeSlug,
  fromReadableSlug
} from "@/shared/utils/slug";

export default function BlogPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const search = useSearchParams();
  // Article-local counters, fallback attempts and pending callbacks belong to one URL.
  const articleKey = JSON.stringify([uuid, search?.get("slug"), search?.get("orig")]);
  return <BlogArticle key={articleKey} />;
}

function BlogArticle() {
  const [views, setViews] = useState<
    number | null
  >(null);
  const [trackView] =
    useTrackViewMutation();
  const [isMobile, setIsMobile] =
    useState(false);
  useEffect(() => {
    const check = () =>
      setIsMobile(
        window.innerWidth < 768
      );
    check();
    window.addEventListener(
      "resize",
      check
    );
    return () =>
      window.removeEventListener(
        "resize",
        check
      );
  }, []);

  const { locale, uuid } = useParams<{
    locale: string;
    uuid: string;
  }>();
  const searchParams = useSearchParams();
  const newsListHref = sectionHref("blog", searchParams?.toString() ?? "");
  const slugFromQuery =
    searchParams?.get("slug") || "";
  const origParam =
    searchParams?.get("orig") || "";
  const decodedOrig =
    origParam && origParam.length > 0
      ? decodeBase64Url(origParam)
      : "";
  const decodedPathSlug = decodeSlug(uuid);
  const initialSlug = useMemo(
    () =>
      decodedOrig ||
      (slugFromQuery
        ? decodeSlug(slugFromQuery)
        : decodedPathSlug),
    [decodedOrig, decodedPathSlug, slugFromQuery]
  );

  const fallbackSlug = useMemo(() => {
    if (slugFromQuery) return null;
    const hasCyrillic =
      /[\u0400-\u04FF]/.test(
        decodedPathSlug
      );
    if (hasCyrillic) return null;
    const restored = fromReadableSlug(
      decodedPathSlug
    );
    return restored !== decodedPathSlug
      ? restored
      : null;
  }, [decodedPathSlug, slugFromQuery]);

  const [slugForApi, setSlugForApi] =
    useState(initialSlug);
  const [triedFallback, setTriedFallback] =
    useState(false);

  useEffect(() => {
    setSlugForApi(initialSlug);
    setTriedFallback(false);
  }, [initialSlug]);

  const { data, isLoading, authorPending, metricsPending, error, refetch } =
    usePublicationDetail(slugForApi);
  const [copySuccess, setCopySuccess] =
    useState(false);

  useEffect(() => {
    if (
      !isLoading && !error &&
      !data?.post &&
      fallbackSlug &&
      !triedFallback
    ) {
      setSlugForApi(fallbackSlug);
      setTriedFallback(true);
    }
  }, [
    data?.post,
    fallbackSlug,
    isLoading,
    error,
    triedFallback
  ]);

  useEffect(() => {
    if (data?.metrics?.databaseId) {
      trackView({
        id: data.metrics.databaseId
      })
        .then((response) => {
          const views = response.data?.views;
          if (typeof views === "number") {
            setViews(views);
          }
        })
        .catch((err) => {
          logger.error(
            err,
            "Ошибка при отслеживании просмотра:"
          );
        });
    }
  }, [data?.metrics?.databaseId, trackView]);

  const post = data?.post;
  const sharePath = useMemo(
    () =>
      buildSharePath(
        post?.slug || slugForApi,
        locale
      ),
    [locale, post?.slug, slugForApi]
  );
  const shareUrl = useMemo(() => {
    if (typeof window !== "undefined") {
      const origin = window.location.origin;
      return `${origin}${sharePath.path}`;
    }
    return sharePath.path;
  }, [sharePath.path]);

  const [shareCount, setShareCount] =
    useState<number>(
      data?.metrics?.shareTotal || 0
    );

  useEffect(() => {
    if (
      data?.metrics?.shareTotal !==
      undefined
    ) {
      setShareCount(
        data.metrics.shareTotal
      );
    }
  }, [data?.metrics?.shareTotal]);

  const [trackShare] =
    useTrackShareMutation();

  const handleShareClick = async (
    channel: string
  ) => {
    if (data?.metrics?.databaseId) {
      trackShare({
        id: data?.metrics?.databaseId,
        ch: channel
      })
        .then((response) => {
          const total = response.data?.total;
          if (typeof total === "number") {
            setShareCount(total);
          }
        })
        .catch((err) => {
          logger.error(
            err,
            "Ошибка при отслеживании просмотра:"
          );
        });
    }
  };

  const telegramShareUrl = useMemo(
    () =>
      `https://t.me/share/url?url=${shareUrl}`,
    [shareUrl]
  );

  const formattedDate = post?.date
    ? new Date(post.date).toLocaleDateString(
        "ru-RU",
        {
          day: "numeric",
          month: "long",
          year: "numeric"
        }
      )
    : "";

  // TODO Remove Reading Time from content
  const cleanContent = (
    content: string
  ) => {
    if (!content) return "";
    let cleaned = content
      .replace(
        /Reading Time:\s*<[^>]*>.*?1\s*minute.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /Reading Time:\s*<[^>]*>.*?<[^>]*>.*?1\s*minute.*?<\/[^>]*>.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /Reading Time:\s*<[^>]*>.*?<[^>]*>.*?<[^>]*>.*?1\s*minute.*?<\/[^>]*>.*?<\/[^>]*>.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /Reading Time:\s*<[^>]*>.*?<[^>]*>.*?<[^>]*>.*?<[^>]*>.*?1\s*minute.*?<\/[^>]*>.*?<\/[^>]*>.*?<\/[^>]*>.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /Reading Time:\s*<[^>]*>.*?<[^>]*>.*?<[^>]*>.*?<[^>]*>.*?<[^>]*>.*?1\s*minute.*?<\/[^>]*>.*?<\/[^>]*>.*?<\/[^>]*>.*?<\/[^>]*>.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /<[^>]*>.*?Reading Time.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /.*Reading Time.*/gi,
        ""
      );
    cleaned = cleaned
      .replace(
        /<[^>]*class="[^"]*rt-time[^"]*"[^>]*>.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /<[^>]*class="[^"]*rt-label[^"]*"[^>]*>.*?<\/[^>]*>/gi,
        ""
      )
      .replace(
        /<[^>]*class="[^"]*rt-[^"]*"[^>]*>.*?<\/[^>]*>/gi,
        ""
      );

    return htmlTypography(cleaned);
  };

  function handlerCopyLink() {
    if (!shareUrl) return;
    const readable = decodeURI(shareUrl);
    navigator.clipboard.writeText(readable);
    setCopySuccess(true);
    handleShareClick("telegram");
    setTimeout(
      () => setCopySuccess(false),
      2000
    );
  }

  if (!post && (isLoading || (!error && fallbackSlug && !triedFallback))) {
    return <ArticleLoading />;
  }

  if (!post) {
    return (
      <LayoutContext showcase="news">
        <LayoutHeader newsActive />
        <LayoutContent>
          <div className="blog-container flex min-h-64 flex-col items-center justify-center gap-4">
            <p role="alert" className="text-lg">
              {error ? "Не удалось загрузить статью." : "Статья не найдена"}
            </p>
            {error && (
              <button className="showcase-action" type="button" onClick={() => void refetch()}>
                Повторить
              </button>
            )}
            <UiLink href={newsListHref} className="underline">Вернуться к новостям</UiLink>
          </div>
        </LayoutContent>
        <LayoutFooter />
      </LayoutContext>
    );
  }

  const avatar = authorPending ? (
    <ShimmerSkeleton style={{ width: 48, height: 48, borderRadius: "50%" }} />
  ) : (
    <LoadingImage
      src={data.author?.avatar?.url || "/img/welcome/team-2.png"}
      width={48}
      height={48}
      className="size-12 rounded-full object-cover select-none"
      alt=""
      unoptimized
    />
  );
  const pendingCount = (
    <span className="flex h-5 items-center">
      <ShimmerSkeleton style={{ width: "2em", height: "0.85em" }} />
    </span>
  );

  return withTypography(
    <LayoutContext showcase="news">
      <LayoutHeader newsActive />
      <LayoutContent>
        <div className="blog-container py-8">
          {isMobile ? (
            <div>
              <ul className="flex items-center gap-2 font-light mt-6">
                <li>
                  <UiLink
                    href="/"
                    className="hover:opacity-50 transition ease-in-out"
                  >
                    Главная
                  </UiLink>
                </li>
                <li>/</li>
                <li>
                  <UiLink
                    href={newsListHref}
                    className="hover:opacity-50 transition ease-in-out"
                  >
                    Новости
                  </UiLink>
                </li>
                <li>/</li>
                <li>
                  <UiLink
                    href={infohubCategoryHref(post?.categories?.nodes?.[0]?.name, searchParams?.toString() ?? "")}
                    className="hover:opacity-50 transition ease-in-out"
                  >
                    {post?.categories
                      ?.nodes?.[0]
                      ?.name ||
                      "Лайфхаки"}
                  </UiLink>
                </li>
              </ul>
              <div className="article-heading">
                <h1>
                  {post?.title ||
                    "Заголовок"}
                </h1>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="w-fit flex flex-row items-center gap-2.5">
                  <div className="w-fit p-0.5 border border-[var(--black)] rounded-full flex-shrink-0">
                    {avatar}
                  </div>
                  <div className="font-light flex flex-col items-start gap-1">
                    <Badge>Автор</Badge>
                    <strong className="text-[var(--primary-black)] font-ruberoid font-semibold text-sm">
                      {post?.author
                        ?.node?.name ||
                        "Автор"}
                    </strong>
                  </div>
                </div>
                <ul className="text-[var(--primary-grey)] flex gap-3 text-sm font-light">
                  <div className="flex flex-col justify-center flex-wrap gap-1">
                    <li className="flex items-center">
                      {formattedDate}
                    </li>
                    <li className="flex items-center gap-1">
                      <Clock3Icon className="h-4" />
                      <ReadingTime
                        html={
                          post?.content ||
                          ""
                        }
                      />
                    </li>
                  </div>
                  <div className="flex flex-col justify-center flex-wrap gap-1">
                    <li className="flex items-center gap-1">
                      <EyeIcon className="h-4" />
                      {metricsPending ? pendingCount : (views ?? data.metrics?.viewsCount ?? "—")}
                    </li>
                    <li className="flex items-center gap-1">
                      <ShareIcon className="h-4" />{" "}
                      {metricsPending ? pendingCount : (data.metrics ? shareCount : "—")}
                    </li>
                  </div>
                </ul>
              </div>
              <div className="flex flex-col sm:flex-row gap-4 md:gap-10">
                <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
                  <ArticleContent html={cleanContent(post.content || "")} />
                  <div className="flex items-center justify-between flex-wrap gap-5">
                    <div className="article-share flex items-center gap-6 text-slate-600">
                      <span className="text-lg font-light">
                        Поделиться
                      </span>
                      <ul className="flex items-center gap-3">
                        <li>
                          <UiLink
                            href={telegramShareUrl}
                            isExternal
                            className="hover:text-[var(--primary-blue)] transition ease-in-out"
                            aria-label="Открыть в Telegram"
                            onClick={() =>
                              void handleShareClick("telegram")
                            }
                          >
                            <TelegramIcon className="h-6" />
                          </UiLink>
                        </li>
                        {/*<li>
                          <UiLink
                            href={`https://wa.me/?text=${encodeURIComponent(window.location.href)}`}
                            isExternal
                            className="hover:text-[var(--primary-blue)] transition ease-in-out"
                            aria-label="Открыть в Whatsapp"
                          >
                            <WhatsappIcon className="h-6" />
                          </UiLink>
                        </li>*/}
                        <li className="relative">
                          {/*<UiLink
                        href="/"
                        isExternal
                        className="hover:text-[var(--primary-blue)] transition ease-in-out"
                      >
                        <Share2Icon className="h-6" />
                      </UiLink>*/}
                          <button
                            aria-label="Скопировать ссылку"
                            className="hover:text-[var(--primary-blue)] transition ease-in-out flex items-center"
                            onClick={
                              handlerCopyLink
                            }
                          >
                            <Share2Icon className="h-6" />
                          </button>
                          {copySuccess && (
                            <p role="status" className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-[var(--light)] text-[var(--primary-grey)] text-sm px-3 py-2 rounded-[20px] whitespace-nowrap prose">
                              Ссылка
                              скопирована
                              в буфер
                              обмена
                            </p>
                          )}
                        </li>
                      </ul>
                    </div>
                    <ul className="flex items-center gap-4 font-segoe-ui text-sm text-[var(--text-secondary)]">
                      <li>
                        <UiLink
                          href="https://t.me/Ihelper_agency"
                          isExternal
                          className="flex items-center gap-2 hover:opacity-70 transition ease-in-out"
                          aria-label="Открыть канал в Telegram"
                        >
                          <TelegramFillIcon className="text-[var(--primary-blue)] h-6" />
                          <span className="font-light">
                            Канал телеграм
                          </span>
                        </UiLink>
                      </li>
                      <li>
                        <UiLink
                          href="https://vk.com/ihelperagency"
                          isExternal
                          className="flex items-center gap-2 hover:opacity-70 transition ease-in-out"
                          aria-label="Открыть страницу ВКонтакте"
                        >
                          <VkFillIcon className="h-6" />
                          <span className="font-light">
                            Мы ВКонтакте
                          </span>
                        </UiLink>
                      </li>
                    </ul>
                  </div>
                  <ul className="flex flex-wrap items-center gap-3 text-slate-600 font-light">
                    {post?.categories?.nodes
                      ?.slice(0)
                      .map(
                        (
                          category: {
                            name: string;
                            slug: string;
                          },
                          index: number
                        ) => (
                          <li
                            className="py-1 px-4 rounded-full border border-[#E5E5E5]"
                            key={index}
                          >
                            {
                              category.name
                            }
                          </li>
                        )
                      )}
                    {data?.metrics?.tags?.nodes?.map(
                      (
                        tag: {
                          name: string;
                          slug: string;
                        },
                        index: number
                      ) => (
                        <li
                          key={index}
                          className="py-1 px-4 rounded-full border border-[#E5E5E5]"
                        >
                          {tag.name}
                        </li>
                      )
                    )}
                  </ul>
                  <SectionBlogBanner />
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div className="article-heading">
                <ul className="flex items-center gap-2 font-light">
                  <li>
                    <UiLink
                      href="/"
                      className="hover:opacity-50 transition ease-in-out"
                    >
                      Главная
                    </UiLink>
                  </li>
                  <li>/</li>
                  <li>
                    <UiLink
                      href={newsListHref}
                      className="hover:opacity-50 transition ease-in-out"
                    >
                      Новости
                    </UiLink>
                  </li>
                  <li>/</li>
                  <li>
                    <UiLink
                      href={infohubCategoryHref(post?.categories?.nodes?.[0]?.name, searchParams?.toString() ?? "")}
                      className="hover:opacity-50 transition ease-in-out"
                    >
                      {post?.categories
                        ?.nodes?.[0]
                        ?.name ||
                        "Лайфхаки"}
                    </UiLink>
                  </li>
                </ul>
                <h1>
                  {post?.title ||
                    "Заголовок"}
                </h1>
              </div>
              <ul className="mb-4 text-[var(--primary-grey)] flex items-center flex-wrap gap-2 text-sm font-light">
                <li className="flex items-center">
                  {formattedDate}
                </li>
                <li className="flex items-center gap-1">
                  <Clock3Icon className="h-4" />
                  <ReadingTime
                    html={
                      post?.content ||
                      ""
                    }
                  />
                </li>
                <li className="flex items-center gap-1">
                  <EyeIcon className="h-4" />
                  {metricsPending ? pendingCount : (views ?? data.metrics?.viewsCount ?? "—")}
                </li>
                <li className="flex items-center gap-1">
                  <ShareIcon className="h-4" />{" "}
                  {metricsPending ? pendingCount : (data.metrics ? shareCount : "—")}
                </li>
              </ul>
              <div className="flex flex-col justify-between gap-4 sm:flex-row md:gap-10">
                <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
                  <ArticleContent html={cleanContent(post.content || "")} />
                  <div className="flex items-center flex-wrap gap-5">
                    <div className="flex items-center gap-6 text-slate-600 order-1">
                      <span className="text-lg font-light">
                        Поделиться
                      </span>
                      <ul className="flex items-center gap-3">
                        <li>
                          <UiLink
                            href={telegramShareUrl}
                            isExternal
                            className="hover:text-[var(--primary-blue)] transition ease-in-out"
                            aria-label="Открыть в Telegram"
                            onClick={() =>
                              void handleShareClick("telegram")
                            }
                          >
                            <TelegramIcon className="h-6" />
                          </UiLink>
                        </li>
                        {/*<li>
                            <UiLink
                              href={`https://wa.me/?text=${encodeURIComponent(window.location.href)}`}
                              isExternal
                              className="hover:text-[var(--primary-blue)] transition ease-in-out"
                              aria-label="Открыть в Whatsapp"
                            >
                              <WhatsappIcon className="h-6" />
                            </UiLink>
                          </li>*/}
                        <li className="relative">
                          {/*<UiLink
                        href="/"
                        isExternal
                        className="hover:text-[var(--primary-blue)] transition ease-in-out"
                      >
                        <Share2Icon className="h-6" />
                      </UiLink>*/}
                          <button
                            aria-label="Скопировать ссылку"
                            className="hover:text-[var(--primary-blue)] transition ease-in-out flex items-center"
                            onClick={
                              handlerCopyLink
                            }
                          >
                            <Share2Icon className="h-6" />
                          </button>
                          {copySuccess && (
                            <p className="absolute top-10 left-1/2 transform -translate-x-1/2 bg-[var(--light)] text-[var(--primary-grey)] text-sm px-3 py-2 rounded-[20px] whitespace-nowrap prose">
                              Ссылка
                              скопирована
                              в буфер
                              обмена
                            </p>
                          )}
                        </li>
                      </ul>
                    </div>
                    <ul className="flex items-center gap-4 font-segoe-ui text-sm text-[var(--text-secondary)] order-3 ml-auto">
                      <li>
                        <UiLink
                          href="https://t.me/Ihelper_agency"
                          isExternal
                          className="flex items-center gap-2 hover:opacity-70 transition ease-in-out"
                          aria-label="Открыть канал в Telegram"
                        >
                          <TelegramFillIcon className="text-[var(--primary-blue)] h-6" />
                          <span className="font-light">
                            Канал телеграм
                          </span>
                        </UiLink>
                      </li>
                      <li>
                        <UiLink
                          href="https://vk.com/ihelperagency"
                          isExternal
                          className="flex items-center gap-2 hover:opacity-70 transition ease-in-out"
                          aria-label="Открыть страницу ВКонтакте"
                        >
                          <VkFillIcon className="h-6" />
                          <span className="font-light">
                            Мы ВКонтакте
                          </span>
                        </UiLink>
                      </li>
                    </ul>
                    <ul className="flex flex-wrap items-center gap-3 text-slate-600 font-light order-2">
                      {post?.categories?.nodes
                        ?.slice(0)
                        .map(
                          (
                            category: {
                              name: string;
                              slug: string;
                            },
                            index: number
                          ) => (
                            <li
                              className="py-1 px-4 rounded-full border border-[#E5E5E5]"
                              key={
                                index
                              }
                            >
                              {
                                category.name
                              }
                            </li>
                          )
                        )}
                      {data?.metrics?.tags?.nodes?.map(
                        (
                          tag: {
                            name: string;
                            slug: string;
                          },
                          index: number
                        ) => (
                          <li
                            key={index}
                            className="py-1 px-4 rounded-full border border-[#E5E5E5]"
                          >
                            {tag.name}
                          </li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
                <div className="flex w-full flex-shrink-0 flex-col gap-4 sm:max-w-72">
                  <div className="w-fit flex flex-row items-center gap-2.5">
                    <div className="w-fit p-0.5 border border-[var(--black)] rounded-full flex-shrink-0">
                      {avatar}
                    </div>
                    <div className="font-light flex flex-col items-start gap-1">
                      <Badge>
                        Автор
                      </Badge>
                      <strong className="text-[var(--primary-black)] font-ruberoid font-semibold text-sm">
                        {post?.author
                          ?.node
                          ?.name ||
                          "Автор"}
                      </strong>
                    </div>
                  </div>
                  <div className="h-full relative">
                    <div className="md:sticky md:top-24">
                      <SectionBlogBanner />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* <SectionGetSubscribe /> */}
          {/* <SectionLatestPosts /> */}
        </div>
      </LayoutContent>
      <LayoutFooter />
    </LayoutContext>
  );
}
