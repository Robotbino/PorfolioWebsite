import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ContactFormComponent, FORM_ENDPOINT } from './contact-form.component';

describe('ContactFormComponent', () => {
  let fixture: ComponentFixture<ContactFormComponent>;
  let host: HTMLElement;
  let fetchSpy: jasmine.Spy;

  const control = (name: string) => host.querySelector<HTMLInputElement>(`[name="${name}"]`)!;

  const fill = (values: Record<string, string>) => {
    for (const [name, value] of Object.entries(values)) {
      control(name).value = value;
      control(name).dispatchEvent(new Event('input'));
    }
  };

  const submit = async () => {
    host.querySelector<HTMLButtonElement>('.form-send')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  const valid = { name: 'Thandi', email: 'thandi@example.com', message: 'Hello & welcome' };

  beforeEach(() => {
    fetchSpy = spyOn(window, 'fetch').and.resolveTo(new Response(null, { status: 200 }));
    fixture = TestBed.createComponent(ContactFormComponent);
    host = fixture.nativeElement;
    document.body.appendChild(host);
    fixture.detectChanges();
  });

  it('posts the fields Netlify needs, URL-encoded', async () => {
    fill(valid);
    await submit();

    const [url, init] = fetchSpy.calls.mostRecent().args;
    expect(url).toBe(FORM_ENDPOINT);
    expect(init.headers['Content-Type']).toBe('application/x-www-form-urlencoded');
    expect(Object.fromEntries(new URLSearchParams(init.body))).toEqual({
      ...valid,
      'form-name': 'contact',
      'bot-field': '',
      subject: 'Portfolio message from Thandi',
    });
  });

  it('confirms a sent message and moves focus to the confirmation', async () => {
    fill(valid);
    await submit();

    const confirmation = host.querySelector('.form-sent');
    expect(confirmation?.textContent).toContain('Message sent.');
    expect(document.activeElement).toBe(confirmation);
  });

  it('blocks an empty form, marks every field and focuses the first', async () => {
    fill({ name: '   ' });
    await submit();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(host.querySelectorAll('[aria-invalid]').length).toBe(3);
    expect(document.activeElement).toBe(control('name'));
  });

  it('rejects a malformed email, then clears the error on edit', async () => {
    fill({ ...valid, email: 'thandi' });
    await submit();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(host.querySelector('#contact-email-error')).not.toBeNull();

    fill({ email: 'thandi@' });
    fixture.detectChanges();
    expect(host.querySelector('#contact-email-error')).toBeNull();
  });

  it('checks a field when its edit is finished', () => {
    fill({ email: 'thandi@example' });
    expect(host.querySelector('#contact-email-error')).toBeNull();

    control('email').dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(host.querySelector('#contact-email-error')).not.toBeNull();
  });

  it('shows the space left only near the message limit', () => {
    fill({ message: 'x'.repeat(4000) });
    fixture.detectChanges();
    expect(host.querySelector('.field-count')).toBeNull();

    fill({ message: 'x'.repeat(4900) });
    fixture.detectChanges();
    expect(host.querySelector('.field-count')?.textContent).toContain('100 characters left');
  });

  it('offers a fresh form after a message is sent', async () => {
    fill(valid);
    await submit();
    host.querySelector<HTMLButtonElement>('.form-again')!.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(control('message').value).toBe('');
    expect(document.activeElement).toBe(control('name'));
  });

  for (const [reason, respond] of [
    ['the server refuses it', () => Promise.resolve(new Response(null, { status: 404 }))],
    ['the network fails', () => Promise.reject(new TypeError('offline'))],
  ] as const) {
    it(`keeps the message and offers the email address when ${reason}`, async () => {
      fetchSpy.and.callFake(respond);
      fill(valid);
      await submit();

      expect(control('message').value).toBe(valid.message);
      expect(host.querySelector('[role="alert"] a')?.getAttribute('href')).toContain('mailto:');
    });
  }

  it('ignores a second press while sending', () => {
    fetchSpy.and.returnValue(new Promise(() => undefined));
    fill(valid);
    const button = host.querySelector<HTMLButtonElement>('.form-send')!;
    button.click();
    button.click();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('declares every submitted field in the page Netlify scans', async () => {
    fill(valid);
    await submit();
    const sent = [...new URLSearchParams(fetchSpy.calls.mostRecent().args[1].body).keys()];

    fetchSpy.and.callThrough();
    const page = await (await fetch(FORM_ENDPOINT)).text();
    const form = new DOMParser().parseFromString(page, 'text/html').forms[0];
    const declared = [...form.elements].map((el) => el.getAttribute('name'));

    expect(form.getAttribute('name')).toBe('contact');
    expect(form.getAttribute('netlify-honeypot')).toBe('bot-field');
    expect(declared.sort()).toEqual(sent.sort());
  });
});
