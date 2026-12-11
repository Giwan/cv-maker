import { ARIA_ROLE } from "../../constants/ui.ts";
import type {
  CardHeadProps,
  CardProps,
  CardTitleProps,
  ErrorCardProps,
} from "../../types/ui/primitives.ts";

export function Card({ children }: CardProps) {
  return <div class="card">{children}</div>;
}

export function CardHead({ children }: CardHeadProps) {
  return <div class="card-head">{children}</div>;
}

export function CardTitle({ children, id }: CardTitleProps) {
  return (
    <h2 id={id} class="card-title">
      {children}
    </h2>
  );
}

export function ErrorCard({ children }: ErrorCardProps) {
  return (
    <div class="card card--error" role={ARIA_ROLE.alert}>
      {children}
    </div>
  );
}
