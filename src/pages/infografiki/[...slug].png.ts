/** Infografiki do pobrania generowane w buildzie: /infografiki/[en/]<strona>/<id>-<szer>x<wys>[-ciemny].png — zob. lib/infografiki/render.ts (grafika z `single` nie ma pliku -ciemny, a z `formats` — pozostałych formatów) */
import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { formatsOf, infographicUrl, renderInfographic, themesOf, type FormatKey } from '@/lib/infografiki/render';
import { infographicSets } from '@/lib/infografiki/zestawy';
import { infographicSetsEn } from '@/lib/infografiki/zestawy-en';

export const getStaticPaths = (() =>
  [...Object.values(infographicSets), ...Object.values(infographicSetsEn)].flatMap((set) =>
    set.items.flatMap((item) =>
      formatsOf(item).flatMap((format) =>
        themesOf(item).map((theme) => ({
          params: { slug: infographicUrl(set, item.id, format, theme).replace(/^\/infografiki\/|\.png$/g, '') },
          props: { set, item, format, theme },
        })),
      ),
    ),
  )) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = async ({ props }) =>
  new Response(new Uint8Array(await renderInfographic(props.set, props.item, props.format, props.theme)), { headers: { 'Content-Type': 'image/png' } });
