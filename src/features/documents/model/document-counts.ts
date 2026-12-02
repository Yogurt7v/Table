import type { IDocument } from './types';

/** Считает документы без подтверждения, которые нужно показать в счётчике. */
export function countUnconfirmedDocuments(documents: IDocument[]): number {
  return documents.reduce((count, document) => count + (document.confirmed ? 0 : 1), 0);
}
