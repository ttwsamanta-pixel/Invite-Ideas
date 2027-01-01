export type Customer = { id: string; name: string; email: string; verifiedAt?: string | null; createdAt: string; googleId?: string | null; _count?: { invitations: number } }
export type AdminOrder = {
  id: string; amount: number; status: string; method: string; source?: string; createdAt: string; paidAt?: string | null; paymentLinkUrl?: string | null
  couponCode?: string | null; discount?: number; offlineReference?: string | null; gatewayPaymentId?: string | null
  invitation: { title: string; owner: { name: string; email: string }; templateVersion: { template: { image: string; category: { name: string } } } }
}
export type AdminInvitation = {
  id: string; title: string; names?: string; status: string; source: string; slug?: string | null; finalEventAt?: string; createdAt?: string
  owner: { name: string; email?: string }
  templateVersion?: { template: { name: string; image: string } }
  order?: { amount: number; status: string; method: string } | null
}
export type AdminLog = { id: string; action: string; targetId?: string; createdAt: string; actor: { name: string } }
export type AdminData = { users: Customer[]; invitations: AdminInvitation[]; orders: AdminOrder[]; logs: AdminLog[] }
export type Run = (action: () => Promise<unknown>, success: string) => Promise<boolean>
