import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';

/** The static page that registers the form with Netlify; see public/__forms.html. */
export const FORM_ENDPOINT = '/__forms.html';

const SEND_TIMEOUT_MS = 15_000;

/** How close to the limit a message gets before the space left is shown. */
const COUNT_FROM = 500;

type Field = 'name' | 'email' | 'message';
type Control = HTMLInputElement | HTMLTextAreaElement;
type FieldErrors = Partial<Record<Field, string>>;

/** Top to bottom, so the first error found is the first one on the page. */
const FIELDS: readonly Field[] = ['name', 'email', 'message'];

const REQUIRED: Record<Field, string> = {
  name: 'Please enter your name.',
  email: 'Please enter your email address.',
  message: 'Please write a message.',
};

/**
 * Sends a message through Netlify Forms. Uses the browser's own form data and
 * validity checks: three fields don't justify adding @angular/forms to the
 * initial bundle.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-contact-form',
  templateUrl: './contact-form.component.html',
  styleUrl: './contact-form.component.css',
})
export class ContactFormComponent {
  readonly state = signal<'editing' | 'sending' | 'sent' | 'failed'>('editing');
  readonly errors = signal<FieldErrors>({});
  readonly maxMessage = 5000;
  /** Characters left in the message, or null while there is plenty of room. */
  readonly charactersLeft = signal<number | null>(null);

  private readonly injector = inject(Injector);
  private readonly confirmation = viewChild<ElementRef<HTMLElement>>('confirmation');
  private readonly nameInput = viewChild<ElementRef<HTMLElement>>('nameInput');

  async send(event: Event): Promise<void> {
    // The native submit would navigate away from the page.
    event.preventDefault();
    if (this.state() === 'sending') {
      return;
    }

    const form = event.target as HTMLFormElement;
    const errors = this.validate(form);
    this.errors.set(errors);
    const firstInvalid = FIELDS.find((field) => errors[field]);
    if (firstInvalid) {
      this.control(form, firstInvalid).focus();
      return;
    }

    const body = new URLSearchParams();
    new FormData(form).forEach((value, key) => body.append(key, String(value).trim()));
    // Netlify uses `subject` as the notification email's subject line.
    body.set('subject', `Portfolio message from ${body.get('name')}`);

    this.state.set('sending');
    try {
      const response = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        // Netlify Forms accepts URL-encoded bodies, not JSON.
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      });
      if (!response.ok) {
        throw new Error(`Contact form rejected with status ${response.status}`);
      }
    } catch {
      this.state.set('failed');
      return;
    }

    this.state.set('sent');
    this.charactersLeft.set(null);
    this.focusOnceRendered(this.confirmation);
  }

  writeAnother(): void {
    this.state.set('editing');
    this.focusOnceRendered(this.nameInput);
  }

  /** Checks a field once its edit is finished, so a typo shows before sending. */
  check(field: Field, event: Event): void {
    const error = this.errorFor(field, event.target as Control);
    this.errors.update((errors) => ({ ...errors, [field]: error }));
  }

  /** `maxlength` cuts a long paste silently, so show the limit as it nears. */
  countMessage(event: Event): void {
    const left = this.maxMessage - (event.target as Control).value.length;
    this.charactersLeft.set(left <= COUNT_FROM ? left : null);
  }

  /** Clears a field's error as soon as it is edited, rather than nagging mid-word. */
  clearError(field: Field): void {
    if (this.errors()[field]) {
      this.errors.update((errors) => ({ ...errors, [field]: undefined }));
    }
  }

  private validate(form: HTMLFormElement): FieldErrors {
    const errors: FieldErrors = {};
    for (const field of FIELDS) {
      const error = this.errorFor(field, this.control(form, field));
      if (error) {
        errors[field] = error;
      }
    }
    return errors;
  }

  private errorFor(field: Field, control: Control): string | undefined {
    // `required` alone accepts a value made only of spaces.
    if (!control.value.trim()) {
      return REQUIRED[field];
    }
    return control.validity.valid
      ? undefined
      : 'Please enter an email address like name@example.com.';
  }

  private control(form: HTMLFormElement, field: Field): Control {
    return form.elements.namedItem(field) as Control;
  }

  /** The form and its confirmation replace each other, taking the focused button along. */
  private focusOnceRendered(target: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
