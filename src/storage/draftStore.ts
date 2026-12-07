import type { DraftFields } from '../forms/contracts.ts';
export type StringStore = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
};
export function draftKey(variant: number) { return `lost-found:report:v1:variant-${variant}`; }

type DraftRecord = { version: 1; variant: number; fields: DraftFields };

// Черновик хранит только эти поля. Телефона среди них нет.
function pick(fields: DraftFields): DraftFields {
  const { title, category, description, extra, foundAt, detail, handedToOffice } = fields;
  return { title, category, description, extra, foundAt, detail, handedToOffice };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Проверяется структура, а не готовность к отправке: пустые строки в черновике допустимы.
function parseDraft(raw: string, variant: number): DraftFields | null {
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return null; }
  if (!isObject(data) || data.version !== 1 || data.variant !== variant || !isObject(data.fields)) return null;
  const { title, category, description, extra, foundAt, detail, handedToOffice } = data.fields;
  if (typeof title !== 'string' || typeof category !== 'string' || typeof description !== 'string'
    || typeof extra !== 'string' || typeof foundAt !== 'string' || typeof detail !== 'string'
    || typeof handedToOffice !== 'boolean') return null;
  // Новый объект только с известными полями: случайно попавший в старый JSON phone не переносится.
  return { title, category, description, extra, foundAt, detail, handedToOffice };
}

export function createDraftStore(storage: StringStore, variant: number) {
  const key = draftKey(variant);
  return {
    async load(): Promise<DraftFields | null> {
      const raw = await storage.getItem(key);
      if (raw === null) return null;
      const fields = parseDraft(raw, variant);
      if (!fields) {
        // Повреждённый или чужой черновик удаляется, форма начинается с пустых значений.
        await storage.removeItem(key);
        return null;
      }
      return fields;
    },
    async save(fields: DraftFields): Promise<void> {
      const record: DraftRecord = { version: 1, variant, fields: pick(fields) };
      await storage.setItem(key, JSON.stringify(record));
    },
    async clear(): Promise<void> {
      // Удаляется только свой ключ, а не всё AsyncStorage приложения.
      await storage.removeItem(key);
    },
  };
}
