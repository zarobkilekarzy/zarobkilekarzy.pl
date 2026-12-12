/**
 * Archiwum kolejek na SOR (lib/sor/archive) jako plik statyczny /prawa-pacjenta/sor/archiwum.json:
 * liczniki miesiąc po miesiącu od początku pomiarów, z których powstaje plik CSV na /dane/do-pobrania/.
 * Kolejny build pobiera go z produkcji i dopisuje tylko nowe dni (bez czytania D1 od początku).
 * Bez archiwum (SOR_HISTORIA=0, lokalny build bez pliku na produkcji) — `null`, jak dane.json.
 */
import type { APIRoute } from 'astro';
import { sorArchive } from '@/lib/sor/history';

export const GET: APIRoute = async () => Response.json(await sorArchive());
