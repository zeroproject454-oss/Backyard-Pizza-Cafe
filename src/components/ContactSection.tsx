import { useState, type FormEvent } from 'react';
import { Check, Send } from 'lucide-react';
import { RESTAURANT_INFO } from '../data/menu';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';
const WEB3FORMS_ACCESS_KEY =
  import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '8a6e5d88-4423-4918-9c75-5a63809d1d65';

export function ContactSection() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('submitting');

    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          subject: 'Nova mensagem - Backyard Pizza Cafe',
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        setStatus('success');
        setName('');
        setPhone('');
        setEmail('');
        setMessage('');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  return (
    <section
      id="contact"
      data-surface="dark"
      className="relative py-20 lg:py-24 bg-[#1a1413] text-[#d9cfc6] scroll-mt-[72px] md:pl-[176px] lg:pl-[192px] overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 65% 65% at 50% 50%, rgba(74, 20, 20, 0.25) 0%, rgba(26, 20, 19, 0) 72%)',
        }}
      />

      <div className="relative z-10 max-w-[1360px] mx-auto px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left Editorial Contact Info */}
          <div className="lg:col-span-5">
            <p className="text-[13px] font-semibold text-[#e8b04a]">05. Contact</p>
            <h2 className="mt-2 font-serif text-[34px] sm:text-[42px] font-semibold leading-[1.08] tracking-[-0.02em] text-[#f6efe6]">
              Send Us a Message.
            </h2>
            <p className="mt-4 text-[15px] leading-[1.72] text-[#d9cfc6] max-w-[42ch]">
              Questions about our menu, family tables in the backyard, or group orders? Send a note
              and our team at Avenue Z will reply shortly.
            </p>

            <div className="mt-8 pt-6 border-t border-[#3a302c] space-y-4 text-[14px]">
              <div>
                <p className="text-[12px] text-[#b9aea4]">Address</p>
                <p className="mt-1 font-medium text-[#f6efe6]">
                  {RESTAURANT_INFO.addressLine1}, {RESTAURANT_INFO.addressLine2}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#b9aea4]">Phone</p>
                <p className="mt-1 font-mono tabular-nums font-medium text-[#e8b04a]">
                  <a href={RESTAURANT_INFO.phoneHref} className="hover:underline">
                    {RESTAURANT_INFO.phone}
                  </a>
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[#b9aea4]">Hours</p>
                <p className="mt-1 font-mono tabular-nums text-[13px] text-[#f6efe6]">
                  {RESTAURANT_INFO.hoursShort}
                </p>
              </div>
            </div>
          </div>

          {/* Right Contact Form */}
          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 lg:p-10 bg-[rgba(36,28,26,0.85)] text-[#d9cfc6] border border-[#3a302c]"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-[13px] font-medium text-[#d9cfc6] mb-2"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-[rgba(0,0,0,0.35)] border border-[#3a302c] px-4 py-3 text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:outline-none focus:border-[#e8b04a] transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-[13px] font-medium text-[#d9cfc6] mb-2"
                  >
                    Phone
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(718) 555-0192"
                    className="w-full bg-[rgba(0,0,0,0.35)] border border-[#3a302c] px-4 py-3 text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:outline-none focus:border-[#e8b04a] transition-colors"
                  />
                </div>
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-email"
                  className="block text-[13px] font-medium text-[#d9cfc6] mb-2"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[rgba(0,0,0,0.35)] border border-[#3a302c] px-4 py-3 text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:outline-none focus:border-[#e8b04a] transition-colors"
                />
              </div>

              <div className="mt-5">
                <label
                  htmlFor="contact-message"
                  className="block text-[13px] font-medium text-[#d9cfc6] mb-2"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  className="w-full bg-[rgba(0,0,0,0.35)] border border-[#3a302c] px-4 py-3 text-[14px] text-[#f6efe6] placeholder:text-[#8a7f78] focus:outline-none focus:border-[#e8b04a] transition-colors resize-y"
                />
              </div>

              {status === 'success' && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-5 p-4 border border-[#e8b04a]/60 bg-[#e8b04a]/12 flex items-center gap-3 text-[14px] text-[#f6efe6]"
                >
                  <Check className="w-4 h-4 text-[#e8b04a] shrink-0" strokeWidth={2.5} />
                  <span>Thank you! We&apos;ll get back to you soon.</span>
                </div>
              )}

              {status === 'error' && (
                <div
                  role="alert"
                  className="mt-5 p-4 border border-[#e8b04a]/60 bg-[rgba(0,0,0,0.35)] text-[14px] text-[#e8b04a]"
                >
                  Something went wrong, please try again.
                </div>
              )}

              <div className="mt-6 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e8b04a] hover:bg-[#f0be62] disabled:opacity-60 text-[#1a1208] font-semibold text-[13px] tracking-[0.08em] uppercase px-8 py-3 min-h-[44px] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b04a]"
                >
                  <span>{status === 'submitting' ? 'Sending...' : 'Send'}</span>
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
