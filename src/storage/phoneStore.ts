import { phoneSchema } from '../forms/itemSchema.ts';
export const PHONE_KEY = 'lost-found-reporter-phone-v1';
export type SecurePort = {
  available(): Promise<boolean>; get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>; remove(key: string): Promise<void>;
};
// Контакт хранится отдельно от черновика и только после явной команды пользователя.
export function createPhoneStore(port: SecurePort) {
  return {
    async load(): Promise<string | null> {
      if (!await port.available()) return null;
      const stored = await port.get(PHONE_KEY);
      if (!stored) return null;
      const checked = phoneSchema.safeParse(stored);
      if (checked.success) return checked.data;
      // Неподходящее значение не подставляется в форму и удаляется.
      await port.remove(PHONE_KEY);
      return null;
    },
    async save(phone: string): Promise<void> {
      const checked = phoneSchema.safeParse(phone);
      if (!checked.success) throw new Error(checked.error.issues[0]?.message ?? 'Телефон не сохранён: неверный номер');
      if (!await port.available()) {
        throw new Error('Телефон не сохранён: защищённое хранилище недоступно. В браузере номер не сохраняется.');
      }
      await port.set(PHONE_KEY, checked.data);
    },
    async clear(): Promise<void> {
      // Удаляется только ключ телефона; другие значения приложения не трогаются.
      if (await port.available()) await port.remove(PHONE_KEY);
    },
  };
}
