import { isSiteDemo } from "@/shared/config/demo";
import {
  NextRequest,
  NextResponse
} from "next/server";
import { z } from "zod";
import { createPublicationCountStore } from "@/shared/server/publication-count";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const selectionSchema = z.object({
  categorySlug: z
    .string()
    .min(1)
    .max(1000)
    .optional(),
  categoryIds: z
    .array(z.string().min(1).max(128))
    .max(17)
    .optional()
});
const state =
  globalThis as typeof globalThis & {
    __publicationCountStore?: ReturnType<
      typeof createPublicationCountStore
    >;
  };
export async function GET(
  request: NextRequest
) {
  const selection =
    selectionSchema.safeParse({
      categorySlug:
        request.nextUrl.searchParams.get(
          "categorySlug"
        ) ?? undefined,
      categoryIds:
        request.nextUrl.searchParams.getAll(
          "categoryId"
        )
    });
  if (!selection.success)
    return NextResponse.json(
      {
        error:
          "Invalid publication filters"
      },
      { status: 400 }
    );
  try {
    if (isSiteDemo) {
      const { selectArticles } = await import("@/shared/server/news-archive");
      return NextResponse.json({ total: selectArticles(selection.data).length });
    }
    state.__publicationCountStore ??=
      createPublicationCountStore({
        endpoint:
          process.env
            .NEXT_PUBLIC_WP_GRAPHQL ||
          "http://localhost:8080/graphql"
      });
    const total =
      await state.__publicationCountStore.get(
        selection.data
      );
    return NextResponse.json(
      { total },
      {
        headers: {
          "Cache-Control":
            "public, max-age=60"
        }
      }
    );
  } catch {
    return NextResponse.json(
      {
        error:
          "Publication count unavailable"
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );
  }
}
