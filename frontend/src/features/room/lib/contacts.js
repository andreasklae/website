// The cards in the index. The same details as in the CV and the footer; a test
// holds them to that.

export const CONTACTS = [
  { id: 'email', tab: 'E', title: { en: 'E-mail', no: 'E-post' }, text: 'andreasklaeboe@gmail.com', copy: 'andreasklaeboe@gmail.com' },
  { id: 'phone', tab: 'P', title: { en: 'Phone', no: 'Telefon' }, text: '+47 967 98 001', copy: '+4796798001' },
  { id: 'github', tab: 'G', title: { en: 'GitHub', no: 'GitHub' }, text: 'github.com/andreasklae', href: 'https://github.com/andreasklae' },
  {
    id: 'linkedin', tab: 'L', title: { en: 'LinkedIn', no: 'LinkedIn' },
    text: 'Andreas Klæboe', href: 'https://www.linkedin.com/in/andreas-kl%C3%A6boe-80a6523b8',
  },
  { id: 'instagram', tab: 'I', title: { en: 'Instagram', no: 'Instagram' }, text: '@andreasklae', href: 'https://instagram.com/andreasklae' },
]

/** The card at `leaf`, which counts on past the last one and round again. */
export const cardOf = (leaf) => ((leaf % CONTACTS.length) + CONTACTS.length) % CONTACTS.length

/** Copies a card, or opens it in a new tab. Resolves to true if something was copied. */
export async function act(contact) {
  if (contact.href) {
    window.open(contact.href, '_blank', 'noopener,noreferrer')
    return false
  }
  try {
    await navigator.clipboard.writeText(contact.copy)
    return true
  } catch { return false }
}
