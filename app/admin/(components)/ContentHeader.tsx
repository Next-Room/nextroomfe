import type { ReactNode } from "react";

type Props = {
  title: ReactNode;
  titleId?: string;
  action?: ReactNode;
  className?: string;
} & (
  | { as?: "h1"; description: ReactNode }
  | { as: "h2"; description?: ReactNode }
);

export default function ContentHeader({
  title,
  titleId,
  description,
  action,
  className,
  as: Heading = "h1",
}: Props) {
  return (
    <header
      className={
        className ? `admin-content-header ${className}` : "admin-content-header"
      }
    >
      <div className="admin-content-header__row">
        <Heading id={titleId}>{title}</Heading>
        {action}
      </div>
      {description && <p>{description}</p>}
    </header>
  );
}
