import { OrderStatus } from '@prisma/client';

export interface TransitionValidationResult {
  valid: boolean;
  currentStatus: OrderStatus;
  targetStatus: OrderStatus;
  allowedNextStates: OrderStatus[];
  error?: string;
}

/**
 * Strict commercial offset state machine transitions.
 * Enforces forward workflow sequence:
 * PRODUCTION_QUEUED -> PLATE_MAKING -> ON_PRESS -> DIE_CUTTING -> READY_TO_SHIP -> SHIPPED
 */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING_PAYMENT]: [OrderStatus.PAID, OrderStatus.PRODUCTION_QUEUED, OrderStatus.PAYMENT_FAILED, OrderStatus.CANCELLED],
  [OrderStatus.PAID]: [OrderStatus.PREFLIGHT_PENDING, OrderStatus.PRODUCTION_QUEUED, OrderStatus.CANCELLED],
  [OrderStatus.PAYMENT_FAILED]: [OrderStatus.PENDING_PAYMENT, OrderStatus.PRODUCTION_QUEUED, OrderStatus.CANCELLED],
  [OrderStatus.PREFLIGHT_PENDING]: [OrderStatus.PRODUCTION_QUEUED, OrderStatus.CANCELLED],
  [OrderStatus.PRODUCTION_QUEUED]: [OrderStatus.PLATE_MAKING, OrderStatus.CANCELLED],
  [OrderStatus.PLATE_MAKING]: [OrderStatus.ON_PRESS, OrderStatus.CANCELLED],
  [OrderStatus.ON_PRESS]: [OrderStatus.DIE_CUTTING, OrderStatus.CANCELLED],
  [OrderStatus.DIE_CUTTING]: [OrderStatus.READY_TO_SHIP, OrderStatus.CANCELLED],
  [OrderStatus.READY_TO_SHIP]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [], // Terminal state
  [OrderStatus.CANCELLED]: [], // Terminal state
};

/**
 * Human-readable action labels for UI buttons and operator guidance
 */
export const STATUS_ACTION_LABELS: Record<string, string> = {
  [`${OrderStatus.PRODUCTION_QUEUED}->${OrderStatus.PLATE_MAKING}`]: 'Advance to CTP Plate Making',
  [`${OrderStatus.PLATE_MAKING}->${OrderStatus.ON_PRESS}`]: 'Start Offset Press Run',
  [`${OrderStatus.ON_PRESS}->${OrderStatus.DIE_CUTTING}`]: 'Move to Die-Cutting & Finishing',
  [`${OrderStatus.DIE_CUTTING}->${OrderStatus.READY_TO_SHIP}`]: 'Mark Ready for Dispatch',
  [`${OrderStatus.READY_TO_SHIP}->${OrderStatus.SHIPPED}`]: 'Dispatch to Carrier',
};

export class OrderStateMachine {
  /**
   * Returns list of allowed next states from the current status
   */
  static getAllowedNextStates(currentStatus: OrderStatus): OrderStatus[] {
    return ALLOWED_TRANSITIONS[currentStatus] || [];
  }

  /**
   * Checks if a transition from currentStatus to targetStatus is valid
   */
  static canTransition(currentStatus: OrderStatus, targetStatus: OrderStatus): boolean {
    const allowed = this.getAllowedNextStates(currentStatus);
    return allowed.includes(targetStatus);
  }

  /**
   * Validates a transition and returns structured result with formatted error message if invalid
   */
  static validateTransition(currentStatus: OrderStatus, targetStatus: OrderStatus): TransitionValidationResult {
    const allowed = this.getAllowedNextStates(currentStatus);

    if (currentStatus === targetStatus) {
      return {
        valid: false,
        currentStatus,
        targetStatus,
        allowedNextStates: allowed,
        error: `Order is already in state ${currentStatus}.`,
      };
    }

    if (allowed.length === 0) {
      return {
        valid: false,
        currentStatus,
        targetStatus,
        allowedNextStates: [],
        error: `Invalid state transition from ${currentStatus} to ${targetStatus}. ${currentStatus} is a terminal state and cannot be modified.`,
      };
    }

    if (!allowed.includes(targetStatus)) {
      const allowedStr = allowed.join(', ');
      return {
        valid: false,
        currentStatus,
        targetStatus,
        allowedNextStates: allowed,
        error: `Invalid state transition from ${currentStatus} to ${targetStatus}. Allowable next states: ${allowedStr}`,
      };
    }

    return {
      valid: true,
      currentStatus,
      targetStatus,
      allowedNextStates: allowed,
    };
  }

  /**
   * Returns the primary next progressive state in the workflow (ignoring CANCELLED)
   */
  static getPrimaryNextState(currentStatus: OrderStatus): OrderStatus | null {
    const allowed = this.getAllowedNextStates(currentStatus);
    const progressive = allowed.filter((s) => s !== OrderStatus.CANCELLED && s !== OrderStatus.PAYMENT_FAILED);
    return progressive.length > 0 ? progressive[0] : null;
  }
}
