import { ARIA_ROLE, HEADING_TAG, UI_CLASS } from "../../constants/ui.ts";
import { classNames } from "../class-names.ts";
import type {
  CardHeadProps,
  CardProps,
  CardTitleProps,
  ErrorCardProps,
} from "../../types/ui/primitives.ts";

export function Card(
  {
    children,
    className,
    style,
    dataQid,
    role,
    labelledBy,
    describedBy,
  }: CardProps,
) {
  return (
    <div
      class={classNames("card", className)}
      style={style}
      data-qid={dataQid}
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
    >
      {children}
    </div>
  );
}

export function CardHead({ children }: CardHeadProps) {
  return <div class="card-head">{children}</div>;
}

function cardTitleClass(hidden: boolean): string {
  return classNames(
    "card-title",
    hidden ? UI_CLASS.visuallyHidden : undefined,
  );
}

export function CardTitle(
  { children, id, hidden = false, as: Heading = HEADING_TAG.card }:
    CardTitleProps,
) {
  return (
    <Heading id={id} class={cardTitleClass(hidden)}>
      {children}
    </Heading>
  );
}

export function ErrorCard({ children }: ErrorCardProps) {
  return (
    <Card className="card--error" role={ARIA_ROLE.alert}>
      {children}
    </Card>
  );
}
