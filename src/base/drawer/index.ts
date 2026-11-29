export { default as MeiDrawer } from './mei-drawer.vue';
export type { DrawerProps, DrawerPlacement, DrawerSize } from './mei-drawer.vue';
// The trigger and the header / body / footer are Modal's, under Drawer names (as upstream re-exports them)
export { default as MeiDrawerTrigger } from '@/base/modal/mei-modal-trigger.vue';
export type { ModalTriggerProps as DrawerTriggerProps } from '@/base/modal/mei-modal-trigger.vue';
export { default as MeiDrawerHeader } from '@/base/modal/mei-modal-header.vue';
export type { ModalHeaderProps as DrawerHeaderProps } from '@/base/modal/mei-modal-header.vue';
export { default as MeiDrawerBody } from '@/base/modal/mei-modal-body.vue';
export type { ModalBodyProps as DrawerBodyProps } from '@/base/modal/mei-modal-body.vue';
export { default as MeiDrawerFooter } from '@/base/modal/mei-modal-footer.vue';
export type { ModalFooterProps as DrawerFooterProps } from '@/base/modal/mei-modal-footer.vue';
