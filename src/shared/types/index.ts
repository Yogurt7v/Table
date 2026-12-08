/**
 * Barrel-реэкспорт доменных типов проекта.
 * Определения распределены по папкам основных модулей, а этот файл сохраняет
 * совместимость существующих импортов из `@/shared/types`.
 */

/** Организации, объекты учёта, пользователи, настройки и членства организаций. */
export type {
  IAccountingObject,
  IOrganization,
  IOrganizationUser,
  IUser,
  IUserSetting,
} from '@/features/admin/model/types';

/** Банковские счета и остатки. */
export type {
  IAccountWithBalance,
  IBalanceHistory,
  IBankAccount,
} from '@/features/accounts/model/types';

/** Счета, файлы, история, отметки оплаты и удалённые счета. */
export type {
  IDeletedInvoice,
  IDeletedInvoiceFile,
  IDeletedInvoiceHistory,
  IInvoice,
  IInvoiceFile,
  IInvoiceHistory,
  IPaymentMark,
  InvoiceColumnId,
  InvoiceHistoryType,
  PaymentMarkStatus,
} from '@/features/invoices/model/types';

/** Уведомления. */
export type { INotification } from '@/features/notifications/model/types';

/** Документы и связанные сущности. */
export type {
  DocumentColumnId,
  DocumentCreationMode,
  DocumentHistoryType,
  DocumentListParams,
  DocumentSourceInfo,
  IDocument,
  IDocumentComment,
  IDocumentFile,
  IDocumentHistory,
} from '@/features/documents/model/types';

/** Почтовая корреспонденция: типы. */
export type {
  DeliveryMethod,
  IDeletedIncomingMail,
  IDeletedMailBase,
  IDeletedMailHistory,
  IDeletedOutgoingMail,
  IIncomingMail,
  IMailActorFields,
  IMailFile,
  IMailHistory,
  IMailRelation,
  IOutgoingMail,
  MailHistoryType,
  MailListParams,
  MailPermissionFlags,
  MailRelationSide,
  MailType,
} from '@/features/mail/model/types';

/** Почтовая корреспонденция: константы способов доставки. */
export {
  MAIL_DELIVERY_METHOD_EMOJI,
  MAIL_DELIVERY_METHOD_NAMES,
} from '@/features/mail/model/types';
