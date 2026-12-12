/**
 * Paczki plików z danymi generowane w buildzie: /media/dane/<slug>.zip — plik CSV (ten sam co /media/dane/<slug>.csv)
 * i README.txt ze źródłem, słownikiem kolumn, granicami danych, historią zmian i licencją (lib/media/dane.ts).
 */
import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from 'astro';
import { DATASETS, datasetZip } from '@/lib/media/dane';

export const getStaticPaths = (() => DATASETS.map((dataset) => ({ params: { plik: dataset.slug }, props: { dataset } }))) satisfies GetStaticPaths;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = ({ props: { dataset }, site }) =>
  new Response(datasetZip(dataset, site!), { headers: { 'Content-Type': 'application/zip' } });
