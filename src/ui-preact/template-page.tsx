import type {
  TemplatePageActionsProps,
  TemplatePageProps,
} from "../types/ui/template.ts";
import { useStrings } from "./locale-context.ts";
import { ScreenTitle } from "./primitives/screen-title.tsx";
import { ScreenHeader, ScreenSubtitle } from "./primitives/screen.tsx";
import { OutlinedButton } from "./primitives/text-button.tsx";
import { TemplateChoices } from "./template-choices.tsx";
import { useDocumentTitle } from "./use-document-title.ts";

function TemplatePageHeader() {
  const strings = useStrings();
  return (
    <ScreenHeader>
      <ScreenTitle focusKey={strings.template.pageTitle}>
        {strings.template.pageTitle}
      </ScreenTitle>
      <ScreenSubtitle>{strings.template.pageIntro}</ScreenSubtitle>
    </ScreenHeader>
  );
}

function TemplatePageActions({ onClose }: TemplatePageActionsProps) {
  const strings = useStrings();
  return (
    <div class="template-page__actions">
      <OutlinedButton
        label={strings.template.backLabel}
        onClick={onClose}
      />
    </div>
  );
}

export function TemplatePage({ template, onClose }: TemplatePageProps) {
  const strings = useStrings();
  useDocumentTitle(strings.template.pageTitle);

  return (
    <section class="template-page">
      <TemplatePageHeader />
      <TemplateChoices template={template} />
      <TemplatePageActions onClose={onClose} />
    </section>
  );
}
