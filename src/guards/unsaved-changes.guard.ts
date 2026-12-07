import { CanDeactivateFn } from '@angular/router';

export interface CanComponentDeactivate {
  canDeactivate: () => boolean | Promise<boolean>;
}

/**
 * Functional route guard that intercepts leaving a form/stepper with unsaved changes.
 * Components implementing CanComponentDeactivate decide whether to allow navigation
 * immediately (e.g., no changes in edit mode, or already saved) or prompt via
 * ConfirmationModalService.
 */
export const unsavedChangesGuard: CanDeactivateFn<CanComponentDeactivate> = (component) => {
  if (!component || typeof component.canDeactivate !== 'function') {
    return true;
  }
  return component.canDeactivate();
};
