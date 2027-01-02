import { Footer, Header } from '../../components/shell'
import { getSiteCopy } from '../../lib/content'
import { serverApi } from '../../lib/data'
import type { SocialLinks } from '../../lib/social'

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [copy, brand] = await Promise.all([getSiteCopy(), serverApi<{ social?: SocialLinks; supportEmail?: string }>('/auth/options')])
  return <><Header /><main>{children}</main><Footer description={copy.footerDescription} social={brand?.social} supportEmail={copy.contactEmail || brand?.supportEmail} /></>
}
