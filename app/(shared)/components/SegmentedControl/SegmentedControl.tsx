"use client";

import { type MouseEvent, ReactNode, useId } from "react";

import styles from "./segmentedControl.module.sass";

type SegmentedControlProps<Value extends string> = {
  label: string;
  options: readonly {
    value: Value;
    label: ReactNode;
    description?: string;
    disabled?: boolean;
  }[];
  value: Value;
  onChange: (value: Value) => void;
  variant?: "default" | "outline";
};

function positionDisabledTooltip(event: MouseEvent<HTMLLabelElement>) {
  const segment = event.currentTarget;
  const tooltip = segment.querySelector<HTMLElement>('[role="tooltip"]');
  const boundary = segment.parentElement?.parentElement?.getBoundingClientRect();
  if (!tooltip || !boundary) return;

  const { left, width } = segment.getBoundingClientRect();
  tooltip.style.setProperty("--tooltip-available-width", `${boundary.width}px`);
  const halfTooltipWidth = tooltip.offsetWidth / 2;
  const center = Math.max(
    boundary.left + halfTooltipWidth,
    Math.min(left + width / 2, boundary.right - halfTooltipWidth)
  );
  tooltip.style.left = `${center - left}px`;
}

export default function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onChange,
  variant = "default",
}: SegmentedControlProps<Value>) {
  const name = useId();

  return (
    <div
      className={styles.track}
      data-variant={variant}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((option) => {
        const labelId = `${name}-${option.value}-label`;
        const descriptionId = option.description
          ? `${name}-${option.value}-description`
          : undefined;

        return (
          <label
            className={styles.segment}
            key={option.value}
            onMouseEnter={
              option.disabled && option.description
                ? positionDisabledTooltip
                : undefined
            }
          >
            <input
              className={styles.input}
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
              aria-labelledby={labelId}
              aria-describedby={descriptionId}
            />
            <span className={styles.label} id={labelId}>
              {option.label}
            </span>
            {option.description && (
              <span
                className={styles.tooltip}
                id={descriptionId}
                role="tooltip"
              >
                {option.description}
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}
