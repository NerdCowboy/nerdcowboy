import recommendationBas from '../../media/images/recommendation-bas.jpg'
import recommendationFede from '../../media/images/recommendation-fede.png'
import recommendationReculos from '../../media/images/recommendation-reculos.png'
import recommendationStephanie from '../../media/images/recommendation-stephanie.png'
import CvsLogo from '../../media/svgs/cvs-health-logo.svg?react'
import HearstLogo from '../../media/svgs/hearst-logo.svg?react'
import TivityLogo from '../../media/svgs/tivity-health-logo.svg?react'
import WalmartLogo from '../../media/svgs/walmart-logo.svg?react'
import type { ArticlePreviewItem } from '../../lib/articles'
import { getBlogPostsSorted, toArticlePreview } from '../../lib/articles'

export const recommendationsUrl =
  'https://linkedin.com/in/nerdcowboy#recommendations'

export const testimonials = {
  bas: {
    avatar: recommendationBas,
    company: '[24]7.ai',
    name: 'Bas Van Helvoort',
    quote:
      'Working with Brent feels like working with a team of 2 to 3 people.',
    title: 'Fmr. Product Manager',
  },
  fede: {
    avatar: recommendationFede,
    company: 'Blackpoint Cyber',
    name: 'Fede Rodriguez',
    quote:
      'He not only shared his extensive knowledge of UX but also imparted countless best practices and design patterns that have significantly enhanced everyone’s skills.',
    title: 'Sr. Software Engineer',
  },
  stephanie: {
    avatar: recommendationStephanie,
    company: 'Tivity Health',
    name: 'Stephanie McCargar-Lundquist',
    quote:
      'Brent is an incredible problem solver. … His creative designs and code solutions to meet the business needs exceeded their expectations.',
    title: 'Fmr. Technical Project Manager',
  },
}

export const shortHook = {
  avatar: recommendationReculos,
  company: 'Blackpoint Cyber',
  name: 'Reculos Gerbi Neto',
  quote: 'It’s rare to find professionals like Brent!',
  title: 'Senior Software Engineer',
}

export const clientLogos = [
  { Logo: WalmartLogo, name: 'Walmart' },
  { Logo: HearstLogo, name: 'Hearst' },
  { Logo: TivityLogo, name: 'Tivity Health' },
  { Logo: CvsLogo, name: 'CVS Health' },
]

export const navLinks = [
  { href: '/about/', label: 'About' },
  { href: '/blog/', label: 'Blog' },
  { href: '/uses/', label: 'Uses' },
  { href: '/contact/', label: 'Contact' },
]

export const socialLinks = [
  { href: 'https://x.com/NerdCowboy', label: 'X' },
  { href: 'https://github.com/NerdCowboy', label: 'GitHub' },
  { href: 'https://www.linkedin.com/in/nerdcowboy/', label: 'LinkedIn' },
]

export const socialIcons: Record<
  string,
  { viewBox: string; d: string; tooltip: string }
> = {
  GitHub: {
    d: 'M15 0a14.85 14.85 0 0 0-4.74 29c.75.14 1-.32 1-.71v-2.77c-4.17.9-5.05-1.75-5.05-1.75a3.94 3.94 0 0 0-1.67-2.17c-1.36-.92.1-.9.1-.9a3.15 3.15 0 0 1 2.3 1.53 3.21 3.21 0 0 0 4.37 1.24 3.15 3.15 0 0 1 1-2c-3.33-.38-6.83-1.65-6.83-7.35A5.72 5.72 0 0 1 7 10.1a5.3 5.3 0 0 1 .15-3.93s1.26-.4 4.13 1.52a14.36 14.36 0 0 1 7.51 0c2.86-1.92 4.12-1.52 4.12-1.52A5.29 5.29 0 0 1 23 10.1a5.72 5.72 0 0 1 1.54 4c0 5.71-3.51 7-6.85 7.33a3.53 3.53 0 0 1 1 2.75v4.08s.27.86 1 .71A14.85 14.85 0 0 0 15 0z',
    tooltip: 'GitHub · Code corral',
    viewBox: '0 0 30 28.99',
  },
  LinkedIn: {
    d: 'M25 0H5a5.05 5.05 0 0 0-5 5v20a5.05 5.05 0 0 0 5 5h20a5.05 5.05 0 0 0 5-5V5a5.05 5.05 0 0 0-5-5zM11.25 24.38H7.5V11.25h3.75zm-1.88-15a1.88 1.88 0 1 1 1.88-1.88 1.88 1.88 0 0 1-1.87 1.88zm15 15h-3.74v-7.5a1.87 1.87 0 1 0-3.75 0v7.5h-3.75V11.25h3.75v2.33c.77-1.06 2-2.33 3.28-2.33a4.47 4.47 0 0 1 4.22 4.69z',
    tooltip: 'LinkedIn · Trail record',
    viewBox: '0 0 30 30',
  },
  X: {
    d: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
    tooltip: 'Holler on X',
    viewBox: '0 0 24 24',
  },
}

export const phone = {
  digits: '480-269-2355',
  href: 'tel:1-480-269-2355',
  label: '480-COWBELL',
}

export const getLatestPosts = async (
  count = 3
): Promise<Array<ArticlePreviewItem>> => {
  const posts = await getBlogPostsSorted()
  return posts.slice(0, count).map((post) => toArticlePreview(post))
}
