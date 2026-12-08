/**
 * Совместимость импортов `@/api/collections` и `@/api/collections/organizations`:
 * реализация живёт в домене `@/features/admin/api`.
 */

export {
  getOrganizations,
  createOrganization,
  updateOrganization,
  updateOrganizationVisibility,
  deleteOrganization,
} from '@/features/admin/api/organizations';
