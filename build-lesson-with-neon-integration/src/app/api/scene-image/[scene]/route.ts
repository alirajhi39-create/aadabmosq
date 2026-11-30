import {
  SCENE_IMAGES_WEBP_BASE64,
  type LessonSceneId,
} from "@/lib/lesson-images";

export const dynamic = "force-static";

export function generateStaticParams() {
  return (Object.keys(SCENE_IMAGES_WEBP_BASE64) as LessonSceneId[]).map(
    (scene) => ({ scene })
  );
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ scene: string }> }
) {
  const { scene } = await context.params;
  const key = scene.replace(/\.(webp|jpg|jpeg|png)$/i, "") as LessonSceneId;
  const b64 = SCENE_IMAGES_WEBP_BASE64[key];

  if (!b64) {
    return new Response("Not Found", { status: 404 });
  }

  const buffer = Buffer.from(b64, "base64");
  return new Response(buffer, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
