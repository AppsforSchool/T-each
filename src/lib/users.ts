import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { db } from '../firebase'
import { hedged } from './hedged'

export type UserInfo = {
	id: string
	name: string
	imageUrl?: string
	profileText?: string
	/** 管理者か（users_random の isAdmin）。管理者は、ユーザー一覧を見られ、他の人のプロフィールも編集できる */
	isAdmin?: boolean
}

const cache = new Map<string, Promise<UserInfo>>()
const listeners = new Set<() => void>()

/** users_random から、名前・アイコンなどを読む（同じIDは、1回だけ読む）。読めなければ、IDを名前として使う。 */
export function loadUser(id: string): Promise<UserInfo> {
	let p = cache.get(id)
	if (!p) {
		p = hedged(() => getDoc(doc(db, 'users_random', id)))
			.then((s) => {
				const d = s.data()
				return {
					id,
					name: typeof d?.name === 'string' && d.name ? d.name : id,
					imageUrl: typeof d?.imageUrl === 'string' && d.imageUrl ? d.imageUrl : undefined,
					profileText: typeof d?.profileText === 'string' ? d.profileText : '',
					isAdmin: d?.isAdmin === true,
				}
			})
			.catch(() => ({ id, name: id }))
		cache.set(id, p)
	}
	return p
}

/** プロフィールを変更したあとに呼ぶ。キャッシュを捨てて、表示中の名前・アイコンを、新しいものに更新する。 */
export function refreshUser(id: string) {
	cache.delete(id)
	listeners.forEach((l) => l())
}

export function useUser(id: string | null | undefined): UserInfo | null {
	const [user, setUser] = useState<UserInfo | null>(null)
	const [version, setVersion] = useState(0)
	useEffect(() => {
		const bump = () => setVersion((v) => v + 1)
		listeners.add(bump)
		return () => {
			listeners.delete(bump)
		}
	}, [])
	useEffect(() => {
		let alive = true
		if (id) loadUser(id).then((u) => alive && setUser(u))
		else setUser(null)
		return () => {
			alive = false
		}
	}, [id, version])
	return user
}
