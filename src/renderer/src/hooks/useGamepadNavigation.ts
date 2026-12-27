import { useEffect, useRef } from 'react';

interface GamepadNavOptions {
  onUp?: () => void;
  onDown?: () => void;
  onLeft?: () => void;
  onRight?: () => void;
  onConfirm?: () => void; // A button / Cross
  onCancel?: () => void;  // B button / Circle
}

export function useGamepadNavigation({
  onUp,
  onDown,
  onLeft,
  onRight,
  onConfirm,
  onCancel
}: GamepadNavOptions) {
  const lastButtonPress = useRef<number>(0);
  const DEBOUNCE_MS = 220;

  useEffect(() => {
    let animationFrameId: number;

    const pollGamepad = () => {
      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = gamepads[0];

      if (gp) {
        const now = Date.now();
        if (now - lastButtonPress.current > DEBOUNCE_MS) {
          const dpadUp = gp.buttons[12]?.pressed;
          const dpadDown = gp.buttons[13]?.pressed;
          const dpadLeft = gp.buttons[14]?.pressed;
          const dpadRight = gp.buttons[15]?.pressed;

          const axisX = gp.axes[0] || 0;
          const axisY = gp.axes[1] || 0;

          if (dpadUp || axisY < -0.5) {
            onUp?.();
            lastButtonPress.current = now;
          } else if (dpadDown || axisY > 0.5) {
            onDown?.();
            lastButtonPress.current = now;
          } else if (dpadLeft || axisX < -0.5) {
            onLeft?.();
            lastButtonPress.current = now;
          } else if (dpadRight || axisX > 0.5) {
            onRight?.();
            lastButtonPress.current = now;
          }

          if (gp.buttons[0]?.pressed) {
            onConfirm?.();
            lastButtonPress.current = now;
          } else if (gp.buttons[1]?.pressed) {
            onCancel?.();
            lastButtonPress.current = now;
          }
        }
      }

      animationFrameId = requestAnimationFrame(pollGamepad);
    };

    animationFrameId = requestAnimationFrame(pollGamepad);
    return () => cancelAnimationFrame(animationFrameId);
  }, [onUp, onDown, onLeft, onRight, onConfirm, onCancel]);
}

