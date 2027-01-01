import classNames from "classnames";
import type { ReactNode } from "react";

type StateMessageProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  role?: "status";
};

export default function StateMessage({
  title,
  description,
  action,
  className,
  role,
}: StateMessageProps) {
  return (
    <div className={classNames("state-message", className)} role={role}>
      <p className="state-message__title">{title}</p>
      {description && (
        <p className="state-message__description">{description}</p>
      )}
      {action && <div className="state-message__action">{action}</div>}
    </div>
  );
}
