import { useEffect, useState } from "react";
import { animate, useMotionValue } from "framer-motion";

interface AnimatedCurrencyProps {
  value: number;
  className?: string;
}

export function AnimatedCurrency({ value, className = "" }: AnimatedCurrencyProps) {
  const motionValue = useMotionValue(value);
  const [display, setDisplay] = useState(() =>
    value.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplay(
          latest.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })
        );
      },
    });
    return () => controls.stop();
  }, [value, motionValue]);

  return <span className={`font-mono tabular-nums ${className}`}>₹{display}</span>;
}
