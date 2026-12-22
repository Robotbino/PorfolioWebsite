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

type Field = 'name' | 'email' | 'message';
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

  private readonly injector = inject(Injector);
  private readonly confirmation = viewChild<ElementRef<HTMLElement>>('confirmation');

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
    // The focused button leaves with the form, so hand focus to its replacement.
    afterNextRender(() => this.confirmation()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }

  /** Clears a field's error as soon as it is edited; it is checked again on send. */
  clearError(field: Field): void {
    if (this.errors()[field]) {
      this.errors.update((errors) => ({ ...errors, [field]: undefined }));
    }
  }

  private validate(form: HTMLFormElement): FieldErrors {
    const errors: FieldErrors = {};
    for (const field of FIELDS) {
      const control = this.control(form, field);
      // `required` alone accepts a value made only of spaces.
      if (!control.value.trim()) {
        errors[field] = REQUIRED[field];
      } else if (!control.validity.valid) {
        errors[field] = 'Please enter an email address like name@example.com.';
      }
    }
    return errors;
  }

  private control(form: HTMLFormElement, field: Field): HTMLInputElement | HTMLTextAreaElement {
    return form.elements.namedItem(field) as HTMLInputElement | HTMLTextAreaElement;
  }
}
