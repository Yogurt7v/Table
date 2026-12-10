/** Заглушка виртуального модуля vite-plugin-pwa, чтобы юнит-тесты могли его резолвить. */
export function useRegisterSW() {
  return {
    needRefresh: [false, () => {}] as [boolean, (value: boolean) => void],
    offlineReady: [false, () => {}] as [boolean, (value: boolean) => void],
    updateServiceWorker: async () => {},
  };
}
